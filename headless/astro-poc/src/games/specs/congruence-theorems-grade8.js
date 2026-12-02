/**
 * משפטי חפיפה — שולחן המיון של אליהו: צ.צ.צ, צ.ז.צ, ז.צ.ז ומה שאינו משפט.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = '#f59e0b', GOOD = '#1d7a46', BAD = '#b91c1c', MUTED = '#475569';
  var RAD = Math.PI / 180;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function norm(v) { var d = Math.sqrt(v.x * v.x + v.y * v.y) || 1; return { x: v.x / d, y: v.y / d }; }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function svgText(x, y, text, size, colour) {
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 15)
      + '" font-weight="700" fill="' + (colour || INK) + '" text-anchor="middle">' + text + '</text>';
  }
  function tick(a, b, n, colour) {
    var u = norm(sub(b, a)), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, out = '';
    for (var k = 0; k < n; k++) {
      var s = (k - (n - 1) / 2) * 7, cx = mx + u.x * s, cy = my + u.y * s;
      out += '<line x1="' + (cx - u.y * 8).toFixed(1) + '" y1="' + (cy + u.x * 8).toFixed(1) + '" x2="' + (cx + u.y * 8).toFixed(1)
        + '" y2="' + (cy - u.x * 8).toFixed(1) + '" stroke="' + colour + '" stroke-width="3" stroke-linecap="round"/>';
    }
    return out;
  }
  function arcD(V, Q, R, r) {
    var u1 = norm(sub(Q, V)), u2 = norm(sub(R, V)), cross = u1.x * u2.y - u1.y * u2.x;
    return 'M' + (V.x + u1.x * r).toFixed(1) + ' ' + (V.y + u1.y * r).toFixed(1) + ' A' + r + ' ' + r + ' 0 0 ' + (cross > 0 ? 1 : 0)
      + ' ' + (V.x + u2.x * r).toFixed(1) + ' ' + (V.y + u2.y * r).toFixed(1);
  }
  /* שרטוט משולש: o.sd טקסט לצלעות, o.tk קווים, o.ag קשתות, o.at טקסט זוויות, o.ds צלע מקווקוות, o.nm שמות קודקודים */
  function drawTri(P, o) {
    var G = { x: (P[0].x + P[1].x + P[2].x) / 3, y: (P[0].y + P[1].y + P[2].y) / 3 };
    var out = '<polygon points="' + P.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ') + '" fill="' + SOFT + '"/>';
    for (var i = 0; i < 3; i++) {
      var a = P[i], b = P[(i + 1) % 3], mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w = norm(sub(mid, G));
      out += '<line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1)
        + '" stroke="' + (o.ds && o.ds[i] ? MUTED : INK) + '" stroke-width="3" stroke-linecap="round"' + (o.ds && o.ds[i] ? ' stroke-dasharray="7 6"' : '') + '/>';
      if (o.tk && o.tk[i]) out += tick(a, b, o.tk[i], MAIN);
      if (o.sd && o.sd[i]) out += svgText(mid.x + w.x * 17, mid.y + w.y * 17 + 5, o.sd[i], 14, MAIN);
      var V = P[i], Q = P[(i + 1) % 3], R = P[(i + 2) % 3], vw = norm(sub(V, G));
      if (o.ag && o.ag[i]) {
        for (var k = 0; k < o.ag[i]; k++) out += '<path d="' + arcD(V, Q, R, 20 + k * 6) + '" fill="none" stroke="' + WARM + '" stroke-width="3"/>';
        if (o.at && o.at[i]) {
          var bis = norm({ x: norm(sub(Q, V)).x + norm(sub(R, V)).x, y: norm(sub(Q, V)).y + norm(sub(R, V)).y });
          out += svgText(V.x + bis.x * 42, V.y + bis.y * 42 + 5, o.at[i], 13, '#b45309');
        }
      }
      if (o.nm) out += svgText(V.x + vw.x * 15, V.y + vw.y * 15 + 6, o.nm[i], 17, INK);
    }
    return out;
  }
  function put(P, ox, bw, bottom) {
    var minx = 1e9, maxx = -1e9, maxy = -1e9;
    P.forEach(function (p) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); maxy = Math.max(maxy, p.y); });
    var dx = ox + (bw - (maxx - minx)) / 2 - minx, dy = bottom - maxy;
    return P.map(function (p) { return { x: p.x + dx, y: p.y + dy }; });
  }
  function fromSides(ab, bc, ca, s) {
    var x = (ab * ab + ca * ca - bc * bc) / (2 * ab), y = Math.sqrt(ca * ca - x * x);
    return [{ x: 0, y: 0 }, { x: ab * s, y: 0 }, { x: x * s, y: -y * s }];
  }
  function sas(p, q, deg, s) {
    return [{ x: 0, y: 0 }, { x: p * s, y: 0 }, { x: q * s * Math.cos(deg * RAD), y: -q * s * Math.sin(deg * RAD) }];
  }
  function asa(bc, db, dc, s) {
    var da = 180 - db - dc, ab = bc * Math.sin(dc * RAD) / Math.sin(da * RAD);
    return [{ x: ab * s * Math.cos(db * RAD), y: -ab * s * Math.sin(db * RAD) }, { x: 0, y: 0 }, { x: bc * s, y: 0 }];
  }
  function ssa(ab, bc, deg, s) {
    var h = ab * Math.sin(deg * RAD), ac = ab * Math.cos(deg * RAD) + Math.sqrt(bc * bc - h * h);
    return [{ x: 0, y: 0 }, { x: ab * Math.cos(deg * RAD) * s, y: -h * s }, { x: ac * s, y: 0 }];
  }
  /* ציור זוג משולשים לשאלה; השרטוט אינו נתון, רק הסימונים */
  function pairPic(p1, p2, o1, o2) {
    return function (ctx) {
      o1.nm = ['A', 'B', 'C']; o2.nm = ['D', 'E', 'F'];
      ctx.draw(drawTri(put(p1, 6, 186, 190), o1) + drawTri(put(p2, 210, 186, 190), o2) + svgText(201, 118, '?', 26, WARM));
    };
  }

  /* סצנה 1: הזווית כלואה? */
  function enclosedScene(ctx) {
    var P = put(sas(7, 5, 55, 28), 100, 196, 205), idx = 0, found = false, tried = false, names = ['A', 'B', 'C'];
    var around = ['AB ו־AC', 'AB ו־BC', 'AC ו־BC'];
    ctx.draw('<style>#vHandle:focus-visible .vDot{stroke:' + INK + ';stroke-width:5}</style>'
      + drawTri(P, { sd: ['7', '', '5'], tk: [1, 0, 2], ds: [false, true, false], nm: names })
      + '<path id="vArc" fill="none" stroke="' + WARM + '" stroke-width="4"/>'
      + '<g id="vHandle" tabindex="0" role="slider" aria-label="סמן הזווית: חיצי המקלדת מחליפים קודקוד, Enter מסמן" aria-valuemin="0" aria-valuemax="2" aria-valuenow="0" aria-valuetext="קודקוד A">'
      + '<circle cx="0" cy="0" r="24" fill="transparent"/><circle class="vDot" cx="0" cy="0" r="11" fill="' + WARM + '" stroke="#fff" stroke-width="2.5"/></g>');
    var hd = ctx.el('vHandle');
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>הקודקוד הכלוא</b><span data-f>עוד לא נמצא</span></div>'
      + '<div><b>קודקוד לא כלוא נבדק</b><span data-t>עוד לא</span></div></div>');
    function show(say) {
      hd.setAttribute('transform', 'translate(' + P[idx].x.toFixed(1) + ' ' + P[idx].y.toFixed(1) + ')');
      hd.setAttribute('aria-valuenow', String(idx));
      hd.setAttribute('aria-valuetext', 'קודקוד ' + names[idx]);
      ctx.el('vArc').setAttribute('d', arcD(P[idx], P[(idx + 1) % 3], P[(idx + 2) % 3], 30));
      ctx.caption('הזווית ' + m('∠' + names[idx]) + ' יוצאת מהצלעות ' + m(around[idx]));
      box.querySelector('[data-f]').textContent = found ? 'A ✓' : 'עוד לא נמצא';
      box.querySelector('[data-t]').textContent = tried ? 'כן ✓' : 'עוד לא';
      if (say) ctx.sfx('tick');
    }
    function go(i) { idx = clamp(i, 0, 2); show(true); }
    function nearest(x, y) {
      var best = 0, bd = 1e9;
      P.forEach(function (p, i) { var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = i; } });
      if (best !== idx) go(best);
    }
    function mark() {
      if (idx === 0) {
        found = true; ctx.sfx('correct');
        ctx.note('כלואה! ' + m('∠A') + ' נמצאת בין ' + m('AB') + ' לבין ' + m('AC') + ', ושתי הצלעות מסומנות. זה מבנה של צ.ז.צ.', 'good');
      } else {
        tried = true; ctx.sfx('error');
        ctx.note(m('∠' + names[idx]) + ' אינה כלואה בין שתי הצלעות הנתונות: ' + (idx === 1 ? m('BC') + ' אינה מסומנת' : m('BC') + ' אינה מסומנת') + '. הצלע השלישית ' + m('BC') + ' (מקווקו) אינה נוגעת ב־' + m('A') + ', ולכן רק ' + m('∠A') + ' בין ' + m('AB') + ' ל־' + m('AC') + '.');
      }
      show(false);
      if (found && tried) { ctx.burst(14); ctx.solved(); }
    }
    ctx.button('קודקוד קודם', function () { go(idx - 1); }, { ghost: true, id: 'vPrev' });
    ctx.button('קודקוד הבא', function () { go(idx + 1); }, { ghost: true, id: 'vNext' });
    ctx.button('סמן כזווית נתונה', mark, { id: 'vMark', target: 'vertexControls' });
    ctx.register('vertexControls', box);
    hd.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); go(idx - 1); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); go(idx + 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mark(); }
    });
    ctx.drag(hd, { start: nearest, move: nearest });
    ctx.note('נתונות רק הצלעות ' + m('AB = 7') + ' ו־' + m('AC = 5') + '. הזז את הסמן הצהוב וסמן זווית נתונה: מצא איפה היא כלואה בין שתי הצלעות, ובדוק גם קודקוד אחד שבו היא אינה כלואה.');
    show(false);
  }

  /* סצנה 2: הוכחה בטענה ונימוק */
  function proofScene(ctx) {
    var A = { x: 40, y: 50 }, B = { x: 200, y: 150 }, C = { x: 70, y: 170 }, D = { x: 170, y: 30 }, M = { x: 120, y: 100 };
    function lbl(P, t) { var w = norm(sub(P, M)); return svgText(P.x + w.x * 14, P.y + w.y * 14 + 6, t, 17, INK); }
    ctx.draw('<polygon points="40,50 120,100 70,170" fill="' + SOFT + '"/><polygon points="200,150 120,100 170,30" fill="' + SOFT + '"/>'
      + '<line x1="40" y1="50" x2="200" y2="150" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>'
      + '<line x1="70" y1="170" x2="170" y2="30" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>'
      + tick(A, M, 1, MAIN) + tick(M, B, 1, MAIN) + tick(C, M, 2, MAIN) + tick(M, D, 2, MAIN)
      + '<path d="' + arcD(M, A, C, 20) + '" fill="none" stroke="' + WARM + '" stroke-width="3"/><path d="' + arcD(M, B, D, 20) + '" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + lbl(A, 'A') + lbl(B, 'B') + lbl(C, 'C') + lbl(D, 'D') + svgText(M.x + 4, M.y - 24, 'M', 15, MAIN));
    var rows = [['AM = MB', 0], ['CM = MD', 0], ['∠AMC = ∠BMD', 1], ['ΔAMC ≅ ΔBMD', 2]];
    var cards = ['נתון', 'זוויות קודקודיות שוות', 'צ.ז.צ'];
    var bad = [[null, 'קודקודיות נותנות שוויון זוויות, אבל זו שורה על צלעות. שוויון הצלעות מסומן בשרטוט: זה נתון.', 'צ.ז.צ מסיקים רק בסוף, אחרי שהצלעות והזווית כבר הוכחו. כאן הצלעות מסומנות כשוות: נתון.'],
      [null, 'קודקודיות נותנות שוויון זוויות, אבל זו שורה על צלעות. שוויון הצלעות מסומן בשרטוט: נתון.', 'צ.ז.צ מסיקים רק בסוף. כאן ' + m('CM = MD') + ' מסומן בשרטוט, ולכן נתון.'],
      ['אין סימון של זוויות שוות בנתונים. השוויון נובע מכך ששני ישרים נחתכים: זוויות קודקודיות.', null, 'צ.ז.צ הוא נימוק לחפיפה ולא לשוויון זוויות.'],
      ['החפיפה אינה נתונה. היא המסקנה שצריך לנמק.', 'קודקודיות נימקה את שוויון הזוויות. את החפיפה מנמקים במשפט: שתי צלעות והזווית שביניהן.', null]];
    var filled = [-1, -1, -1, -1], active = 0, skipClick = false, drag = null;
    var html = '<div role="group" aria-label="טבלת ההוכחה: טענה ונימוק" data-rows style="display:flex;flex-direction:column;gap:6px;align-self:stretch">';
    rows.forEach(function (r, i) {
      html += '<button type="button" data-row="' + i + '" style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:48px;width:100%;padding:6px 12px;border-radius:12px;background:#fff;font:700 15px inherit;cursor:pointer;color:' + INK + '">'
        + '<bdi dir="ltr" class="math">' + r[0] + '</bdi><span data-slot>בחר נימוק</span></button>';
    });
    html += '</div><div role="group" aria-label="כרטיסי נימוק" data-cards style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px">';
    cards.forEach(function (c, i) {
      html += '<button type="button" data-card="' + i + '" style="min-height:48px;min-width:48px;padding:6px 14px;border-radius:12px;border:2px solid ' + MAIN + ';background:' + SOFT + ';color:' + INK + ';font:700 14.5px inherit;cursor:grab;touch-action:none">' + c + '</button>';
    });
    var box = ctx.extra(html + '</div>');
    var rowEls = box.querySelectorAll('[data-row]'), cardEls = box.querySelectorAll('[data-card]');
    function render() {
      rowEls.forEach(function (el, i) {
        var done = filled[i] >= 0;
        el.style.border = '3px solid ' + (done ? GOOD : i === active ? WARM : LINE);
        el.setAttribute('aria-current', i === active ? 'true' : 'false');
        el.querySelector('[data-slot]').textContent = done ? cards[filled[i]] + ' ✓' : (i === active ? 'השורה הפעילה' : 'בחר נימוק');
        el.querySelector('[data-slot]').style.color = done ? GOOD : MUTED;
      });
    }
    function setActive(i, focus) { active = clamp(i, 0, 3); render(); if (focus) rowEls[active].focus(); }
    function nextOpen() { for (var k = 0; k < 4; k++) { if (filled[k] < 0) return k; } return -1; }
    function place(r, c) {
      if (filled[r] >= 0) { ctx.note('השורה הזאת כבר מלאה. בחר שורה אחרת.'); return; }
      if (c === rows[r][1]) {
        filled[r] = c; ctx.sfx('correct');
        var n = nextOpen();
        if (n >= 0) active = n;
        ctx.note('נכון. ' + m(rows[r][0]) + ' ' + (r === 3 ? 'נובע מ' + m('AM = MB') + ', ' + m('CM = MD') + ' והזווית שביניהן: צ.ז.צ, בהתאמה ' + m('A↔B, M↔M, C↔D') + '.' : 'מנומק כאן: ' + cards[c] + '.'), 'good');
        render();
        if (n < 0) { ctx.caption(m('ΔAMC ≅ ΔBMD')); ctx.burst(14); ctx.solved(); }
      } else {
        ctx.sfx('error'); active = r; render(); ctx.note(bad[r][c]);
      }
    }
    rowEls.forEach(function (el, i) {
      el.addEventListener('click', function () { setActive(i, false); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i + 1, true); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i - 1, true); }
      });
    });
    cardEls.forEach(function (el, i) {
      el.addEventListener('click', function () { if (skipClick) { skipClick = false; return; } place(active, i); });
      el.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (j !== null) { e.preventDefault(); cardEls[clamp(j, 0, 2)].focus(); }
      });
      el.addEventListener('pointerdown', function (e) { drag = { c: i, x: e.clientX, y: e.clientY, moved: false }; });
    });
    function onMove(e) { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true; }
    function onUp(e) {
      var d = drag; drag = null;
      if (!d || !d.moved) return;
      skipClick = true;
      var t = document.elementFromPoint(e.clientX, e.clientY), row = t && t.closest ? t.closest('[data-row]') : null;
      if (row) { active = Number(row.getAttribute('data-row')); place(active, d.c); }
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    ctx.onTeardown(function () { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); });
    ctx.button('שורה קודמת', function () { setActive(active - 1, false); }, { ghost: true, id: 'rowPrev' });
    ctx.button('שורה הבאה', function () { setActive(active + 1, false); }, { ghost: true, id: 'rowNext' });
    ctx.register('proofTable', box);
    ctx.note('נתון: ' + m('AM = MB') + ' ו־' + m('CM = MD') + ' (קווים בשרטוט). בחר שורה, ואז לחץ על כרטיס נימוק או גרור אותו לשורה.');
    render();
  }

  var D1 = ['צ.צ.צ', 'צ.ז.צ', 'ז.צ.ז'];
  var steps = [
    {
      mode: 'intro', tA: 'משפטי חפיפה', sub: 'בוחרים משפט חפיפה לפי מה שמסומן בשרטוט, לא לפי המראה שלו.',
      tip: 'שלום, אני אליהו. שני משולשים חופפים אם אפשר להניח אחד על השני. אני לא מודד הכול, אני בודק שלושה נתונים נכונים.',
      emoji: '🔺', eq: m('ΔABC ≅ ΔDEF'),
      note: 'בכל שלב אפשר לפעול בגרירה, בכפתורי המסך או במקלדת (Tab, Enter, רווח וחיצים).',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'איפה הזווית כלואה?',
      sub: 'גרור את הסמן הצהוב, או השתמש בכפתורים שמתחת, או במקלדת: Tab לסמן, חיצים להחלפת קודקוד, Enter לסימון.',
      tip: 'זווית כלואה כשהיא נמצאת בין שתי הצלעות הנתונות. בדוק את ' + m('A') + ' וגם קודקוד אחד אחר.',
      cue: 'סמן את הקודקוד הכלוא וקודקוד אחד לא כלוא', cueDone: 'הבנת מה כלוא ומה לא. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 250], alt: 'משולש ABC שבו AB שווה 7 ו־AC שווה 5 מסומנות, והצלע BC מקווקו; סמן זווית שאפשר להזיז בין הקודקודים',
      nudge: { target: 'vertexControls', text: 'הזז את הסמן בחיצים או בכפתורי קודקוד קודם והבא, ולחץ סמן כזווית נתונה.' }, setup: enclosedScene
    },
    {
      mode: 'quiz', tA: 'שלוש צלעות', sub: 'במשולש ' + m('ABC') + ' הצלעות הן ' + m('AB = 4') + ', ' + m('BC = 5') + ', ' + m('CA = 6') + '. במשולש ' + m('DEF') + ': ' + m('DE = 6') + ', ' + m('EF = 4') + ', ' + m('FD = 5') + '. איזה משפט מוכיח חפיפה?',
      tip: 'התאם צלע לצלע לפי האורך ולא לפי סדר האותיות. אילו נתונים יש כאן בכלל?', btn: 'המשך ←',
      aspect: [402, 220], alt: 'שני משולשים עם אורכי צלעות 4, 5, 6 ו־6, 4, 5 וקווים בצלעות המתאימות', setup: pairPic(fromSides(4, 5, 6, 24), fromSides(6, 4, 5, 24), { sd: ['4', '5', '6'], tk: [1, 2, 3] }, { sd: ['6', '4', '5'], tk: [3, 1, 2] }),
      win: 'נכון. ' + m('AB = EF = 4') + ', ' + m('BC = FD = 5') + ', ' + m('CA = DE = 6'), wrongSay: 'ספור אילו סוגי נתונים יש: צלעות, זוויות, או שניהם?',
      opts: [
        { t: D1[0], c: true, f: 'שלוש צלעות בהתאמה מספיקות. ' + m('AB = EF') + ', ' + m('BC = FD') + ', ' + m('CA = DE') + ', ולכן ' + m('ΔABC ≅ ΔEFD') + '. סדר האותיות הוא ההתאמה; אלה אינן שלוש צלעות שוות במשולש אחד.' },
        { t: D1[1], f: 'אין כאן נתון של זווית בכלל, ולכן אי אפשר להשתמש בצ.ז.צ.' },
        { t: D1[2], f: 'אין כאן נתון של זווית, רק שלוש צלעות. ז.צ.ז דורש שתי זוויות.' },
        { t: 'אין מספיק נתונים', f: 'שלוש צלעות כן מספיקות: זה משפט צ.צ.צ.' }
      ],
      hints: ['שלוש הצלעות בכל משולש הן ' + m('4, 5, 6') + ' בסדר כלשהו.', 'התאם כל אורך לאורך השווה לו במשולש השני.', 'אין זוויות בנתונים, לכן המשפט מבוסס על שלוש צלעות.']
    },
    {
      mode: 'quiz', tA: 'שתי צלעות וזווית', sub: 'נתון ' + m('AB = DE = 7') + ', ' + m('AC = DF = 5') + ' ו־' + m('∠A = ∠D = 50°') + '. איזה משפט מוכיח חפיפה?',
      tip: 'בדוק בין אילו שתי צלעות נמצאת הזווית ' + m('A') + '.', btn: 'המשך ←',
      aspect: [402, 220], alt: 'שני משולשים עם שתי צלעות מסומנות 7 ו־5 וזווית של 50 מעלות ביניהן', setup: pairPic(sas(7, 5, 50, 22), sas(7, 5, 50, 22), { sd: ['7', '', '5'], tk: [1, 0, 2], ag: [1, 0, 0], at: ['50°'] }, { sd: ['7', '', '5'], tk: [1, 0, 2], ag: [1, 0, 0], at: ['50°'] }),
      win: 'נכון. הזווית ' + m('A') + ' כלואה בין ' + m('AB') + ' ל־' + m('AC') + ', ולכן ' + m('ΔABC ≅ ΔDEF') + ' עם ' + m('A↔D, B↔E, C↔F') + '.',
      wrongSay: 'בדוק בין אילו שתי צלעות נמצאת הזווית.',
      opts: [
        { t: D1[1], c: true, f: 'הזווית ' + m('A') + ' בין ' + m('AB') + ' ל־' + m('AC') + ' (כמו ' + m('D') + ' בין ' + m('DE') + ' ל־' + m('DF') + '). לכן צ.ז.צ, ו־' + m('A↔D, B↔E, C↔F') + '.' },
        { t: D1[2], f: 'יש שתי צלעות וזווית אחת, לא שתי זוויות. ז.צ.ז לא מתאים.' },
        { t: D1[0], f: 'רק שתי צלעות נתונות. צ.צ.צ דורש שלוש.' },
        { t: 'אי אפשר לדעת', f: 'הזווית כלואה בין שתי הצלעות הנתונות, ולכן כן אפשר לדעת: צ.ז.צ.' }
      ],
      hints: ['הצלעות הנתונות יוצאות מהקודקוד ' + m('A') + '.', 'הזווית ' + m('A') + ' נמצאת בין ' + m('AB') + ' לבין ' + m('AC') + '.', 'שתי צלעות והזווית שביניהן: צ.ז.צ.']
    },
    {
      mode: 'scene', tA: 'מנמקים כל שורה בהוכחה',
      sub: 'בחר שורה ולחץ על כרטיס נימוק, או גרור כרטיס לשורה. במקלדת: חיצים למעלה ולמטה בין שורות, חיצים בין כרטיסים, Enter להצבה.',
      tip: 'בכל שורה שואלים: האם זה נתון, האם זה נובע מהשרטוט, או שזו מסקנה ממשפט?',
      cue: 'מלא את ארבע השורות', cueDone: 'כל השורות מנומקות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [240, 200], alt: 'שני קטעים AB ו־CD נחתכים בנקודה M; AM שווה MB ו־CM שווה MD מסומנים, והזוויות AMC ו־BMD מסומנות',
      nudge: { target: 'proofTable', text: 'בחר שורה ואז כרטיס נימוק. אפשר גם בחיצים ובכפתורי שורה קודמת והבאה.' }, setup: proofScene
    },
    {
      mode: 'quiz', tA: 'שתי זוויות וצלע', sub: 'נתון ' + m('∠B = ∠E = 40°') + ', ' + m('∠C = ∠F = 65°') + ' ו־' + m('BC = EF = 8') + '. איזה משפט מוכיח חפיפה?',
      tip: 'בדוק איפה נמצאת הצלע ' + m('BC') + ' ביחס לזוויות ' + m('B') + ' ו־' + m('C') + '.', btn: 'המשך ←',
      aspect: [402, 220], alt: 'שני משולשים עם זוויות 40 ו־65 מעלות והצלע ביניהן באורך 8', setup: pairPic(asa(8, 40, 65, 19), asa(8, 40, 65, 19), { sd: ['', '8', ''], tk: [0, 1, 0], ag: [0, 1, 2], at: ['', '40°', '65°'] }, { sd: ['', '8', ''], tk: [0, 1, 0], ag: [0, 1, 2], at: ['', '40°', '65°'] }),
      win: 'נכון. ' + m('BC') + ' בין ' + m('B') + ' ל־' + m('C') + '. בדיקה: ' + m('180° − 40° − 65° = 75°') + ' בשני המשולשים.',
      wrongSay: 'ספור זוויות וצלעות בנתונים, ובדוק אם הצלע בין שתי הזוויות.',
      opts: [
        { t: D1[2], c: true, f: m('BC') + ' נמצאת בין ' + m('B') + ' ל־' + m('C') + ', לכן ז.צ.ז. גם ' + m('∠A = 180° − 40° − 65° = 75° = ∠D') + '.' },
        { t: D1[1], f: 'יש רק צלע אחת נתונה, לא שתיים. צ.ז.צ לא מתאים.' },
        { t: 'ז.ז.ז', f: 'אין משפט כזה. שלוש זוויות שוות נותנות רק משולשים דומים: אותה צורה, לא בהכרח אותו גודל.' },
        { t: D1[0], f: 'נתונה רק צלע אחת, לא שלוש.' }
      ],
      hints: ['יש כאן שתי זוויות וצלע אחת.', 'הצלע ' + m('BC') + ' מחברת את הקודקודים ' + m('B') + ' ו־' + m('C') + '.', 'שתי זוויות והצלע שביניהן: ז.צ.ז.']
    },
    {
      mode: 'quiz', tA: 'זווית שאינה כלואה', sub: 'נתון ' + m('AB = DE = 6') + ', ' + m('BC = EF = 5') + ' ו־' + m('∠A = ∠D = 30°') + '. מה אפשר להסיק?',
      tip: 'בדוק אם ' + m('A') + ' נמצאת בין ' + m('AB') + ' לבין ' + m('BC') + '. השרטוט אינו נתון: רק מה שמסומן נחשב.', btn: 'לסיכום ←',
      aspect: [402, 220], alt: 'שני משולשים עם AB שווה 6 ו־BC שווה 5 וזווית 30 מעלות בקודקוד A, שאינה בין שתי הצלעות', setup: pairPic(ssa(6, 5, 30, 16), ssa(6, 5, 30, 16), { sd: ['6', '5', ''], tk: [1, 2, 0], ag: [1, 0, 0], at: ['30°'] }, { sd: ['6', '5', ''], tk: [1, 2, 0], ag: [1, 0, 0], at: ['30°'] }),
      win: 'נכון. ' + m('AC ≈ 9.2') + ' או ' + m('AC ≈ 1.2') + ': שני משולשים שונים מקיימים את הנתונים.',
      wrongSay: 'הזווית יוצאת מ־A, אך BC אינה נוגעת ב־A. בדוק אם היא כלואה.',
      opts: [
        { t: 'לא מבטיח חפיפה', c: true, f: 'הזווית ' + m('A') + ' אינה בין ' + m('AB') + ' ל־' + m('BC') + '. לפי חוק הקוסינוסים ' + m('AC ≈ 9.2') + ' או ' + m('AC ≈ 1.2') + ', כלומר שני משולשים שונים. השרטוט אינו נתון.' },
        { t: D1[1], f: 'הזווית אינה כלואה בין שתי הצלעות, לכן צ.ז.צ לא חל.' },
        { t: D1[2], f: 'יש רק זווית אחת, לא שתיים. ז.צ.ז לא חל.' },
        { t: D1[0], f: 'רק שתי צלעות נתונות. צ.צ.צ דורש שלוש.' }
      ],
      hints: ['הצלעות הנתונות הן ' + m('AB') + ' ו־' + m('BC') + '. הן נפגשות ב־' + m('B') + '.', 'הזווית נתונה ב־' + m('A') + ', ולא בין שתי הצלעות.', 'ללא זווית כלואה אין משפט, ואפשר לבנות שני משולשים שונים.']
    },
    {
      mode: 'finish', tA: 'סיימת את שולחן המיון',
      sub: 'שלוש הצלעות, או שתי צלעות והזווית שביניהן, או שתי זוויות והצלע שביניהן.',
      tip: 'כל הכבוד. אתה יודע מה כלוא, מה לא כלוא, ומה אינו משפט: שלוש זוויות שוות, וצלעות עם זווית שאינה ביניהן.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'חפיפה נכתבת לפי ההתאמה:',
      formula: m('ΔABC ≅ ΔDEF')
    }
  ];

  var BONUS = [
    ['AB = DE, BC = EF, CA = FD', 0, 'שלוש צלעות בהתאמה: צ.צ.צ.'],
    ['AB = DE, ∠A = ∠D, AC = DF', 1, 'הזווית A בין AB ל־AC: צ.ז.צ.'],
    ['AB = DE, ∠B = ∠E, BC = EF', 1, 'הזווית B בין AB ל־BC: צ.ז.צ.'],
    ['∠A = ∠D, AB = DE, ∠B = ∠E', 2, 'AB בין הזוויות A ו־B: ז.צ.ז.'],
    ['∠B = ∠E, BC = EF, ∠C = ∠F', 2, 'BC בין הזוויות B ו־C: ז.צ.ז.'],
    ['AB = DE, BC = EF, ∠A = ∠D', 3, 'הזווית A אינה בין AB ל־BC: אין משפט.'],
    ['AC = DF, BC = EF, ∠A = ∠D', 3, 'הזווית A אינה בין AC ל־BC: אין משפט.'],
    ['∠A = ∠D, ∠B = ∠E, ∠C = ∠F', 3, 'שלוש זוויות שוות: אין משפט חפיפה, רק דמיון.']
  ];

  window.NoamGame.boot({
    slug: 'congruence-theorems-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'צ.צ.צ והתאמת צלעות', math: 'AB = EF, BC = FD, CA = DE' },
      { step: 3, name: 'צ.ז.צ עם זווית כלואה', math: 'AB = DE, ∠A = ∠D, AC = DF' },
      { step: 5, name: 'ז.צ.ז עם צלע כלואה', math: '180° − 40° − 65° = 75°' },
      { step: 6, name: 'זווית שאינה כלואה', math: 'AC ≈ 9.2, AC ≈ 1.2' }
    ],
    bonus: {
      label: 'מכונת המשפט', closeLabel: 'סגור את המכונה',
      hint: 'קבל שלושה נתונים ובחר משפט, או אין משפט.',
      setup: function (box, ctx) {
        var cur = 0;
        box.innerHTML = '<div class="bTitle">מכונת המשפט</div>'
          + '<div class="bSub">בכל סיבוב שלושה נתונים על שני משולשים. בחר משפט, או אין משפט. אפשר בלחיצה, ב־Tab ו־Enter.</div>'
          + '<div class="bChip" data-d dir="ltr"></div>'
          + '<div data-b style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"></div>'
          + '<div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-roll>🎲 נתונים חדשים</button>';
        var bx = box.querySelector('[data-b]'), ok = box.querySelector('[data-ok]');
        ['צ.צ.צ', 'צ.ז.צ', 'ז.צ.ז', 'אין משפט'].forEach(function (t, i) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'bDice'; b.textContent = t;
          b.addEventListener('click', function () {
            var good = i === BONUS[cur][1];
            ok.hidden = false;
            ok.textContent = (good ? 'נכון! ' : 'עוד לא. ') + BONUS[cur][2];
            ok.style.color = good ? GOOD : BAD;
            ctx.sfx(good ? 'correct' : 'error');
          });
          bx.appendChild(b);
        });
        function draw() {
          box.querySelector('[data-d]').textContent = BONUS[cur][0];
          ok.hidden = true;
        }
        box.querySelector('[data-roll]').addEventListener('click', function () {
          var n = Math.floor(Math.random() * BONUS.length);
          cur = n === cur ? (n + 1) % BONUS.length : n;
          ctx.sfx('click'); draw();
        });
        draw();
      }
    }
  });
}());
