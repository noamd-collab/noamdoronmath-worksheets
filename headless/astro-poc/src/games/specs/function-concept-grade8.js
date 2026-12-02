/** בודק ההתאמות: לכל קלט פלט אחד. שופטים התאמות בתרשים חצים, בטבלה, בגרף ובביטוי, ומתקנים נתון אחד. */
(function () {
 'use strict';
 var m = window.NoamGame.m;
 var PAL = window.NoamGame.palette;
 var MUTED = '#475569', BAD = '#b91c1c';
 function num(v) { return v < 0 ? '\u2212' + Math.abs(v) : String(v); }
 function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
 function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
 function mt(x, y, label, size, colour, anchor) {
  return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 14)
   + '" fill="' + (colour || PAL.ink) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
 }
 function ht(x, y, label, size, colour, anchor) {
  return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 13)
   + '" font-weight="700" fill="' + (colour || MUTED) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
 }
 function btnStyle() {
  return 'min-height:44px;min-width:44px;border:2px solid ' + PAL.main + ';border-radius:12px;background:' + PAL.soft
   + ';color:' + PAL.dark + ';font-size:14px;font-weight:700;padding:0 8px;cursor:pointer';
 }
 var FOCUS = '<style>.fc button:focus-visible,.fc [tabindex]:focus-visible,#sceneSvg [tabindex]:focus-visible{outline:3px solid #b45309;outline-offset:2px}.fc button{min-height:44px;min-width:44px}</style>';
 function paintBtn(b, on, good) {
  b.setAttribute('aria-pressed', String(!!on));
  b.style.background = on ? (good ? PAL.goodSoft : '#fde8ec') : PAL.soft;
  b.style.borderColor = on ? (good ? PAL.good : BAD) : PAL.main;
 }
 function paintSel(b, on) {
  b.setAttribute('aria-pressed', String(!!on));
  b.style.background = on ? PAL.warmSoft : PAL.soft;
  b.style.borderColor = on ? PAL.warm : PAL.main;
 }
 /** Left and right arrows move focus between sibling buttons. */
 function arrowNav(box, sel) {
  box.addEventListener('keydown', function (ev) {
   var k = ev.key;
   if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown') return;
   var list = Array.prototype.slice.call(box.querySelectorAll(sel)).filter(function (b) { return !b.disabled; });
   var at = list.indexOf(document.activeElement);
   if (at < 0) return;
   ev.preventDefault();
   var step = (k === 'ArrowRight' || k === 'ArrowDown') ? 1 : -1;
   list[(at + step + list.length) % list.length].focus();
  });
 }
 function judgeHtml(key, title) {
  return '<div style="display:flex;flex-direction:column;gap:6px;align-items:stretch"><b style="font-size:12.5px;text-align:center">' + title + '</b>'
   + ['yes', 'no'].map(function (v) {
    var lab = v === 'yes' ? 'פונקציה' : 'לא פונקציה';
    return '<button type="button" data-j="' + key + '" data-v="' + v + '" aria-pressed="false" aria-label="' + title + ': ' + lab
     + '" style="' + btnStyle() + '">' + lab + '</button>';
   }).join('')
   + '<div data-st="' + key + '" style="min-height:20px;font-size:13px;font-weight:800;text-align:center"></div></div>';
 }
 function wireJudge(box, ask) {
  box.querySelectorAll('[data-j]').forEach(function (b) {
   b.addEventListener('click', function () {
    var key = b.getAttribute('data-j'), yes = b.getAttribute('data-v') === 'yes';
    var right = ask(key, yes);
    ['yes', 'no'].forEach(function (v) {
     paintBtn(box.querySelector('[data-j="' + key + '"][data-v="' + v + '"]'), (v === 'yes') === yes, right);
    });
    var st = box.querySelector('[data-st="' + key + '"]');
    st.textContent = right ? '✓ נכון' : '✗ בדוק שוב';
    st.style.color = right ? PAL.good : BAD;
   });
  });
 }
 function stepHtml(name, dn, up, dnAria, upAria) {
  return '<div class="stepper" dir="ltr" style="align-self:stretch"><div class="unit" dir="ltr">'
   + '<bdi class="math var" dir="ltr">' + name + '</bdi>'
   + '<button type="button" data-dn aria-label="' + dnAria + '">' + dn + '</button>'
   + '<bdi class="var math" dir="ltr" data-val aria-live="polite" style="min-width:34px">0</bdi>'
   + '<button type="button" data-up aria-label="' + upAria + '">' + up + '</button></div></div>';
 }
 /** One value, three routes: buttons, arrow keys on the handle, and a drag. */
 function slider(ctx, o) {
  var cur = o.start;
  function set(next, acted) {
   cur = clamp(next, o.min, o.max);
   if (o.handle) {
    o.handle.setAttribute('transform', 'translate(' + o.px(cur) + ' 0)');
    o.handle.setAttribute('aria-valuenow', String(cur));
    o.handle.setAttribute('aria-valuetext', o.text(cur));
   }
   var v = o.box.querySelector('[data-val]');
   if (v) v.textContent = num(cur);
   o.onChange(cur, acted);
  }
  o.box.querySelector('[data-dn]').addEventListener('click', function () { ctx.sfx('tick'); set(cur - 1, true); });
  o.box.querySelector('[data-up]').addEventListener('click', function () { ctx.sfx('tick'); set(cur + 1, true); });
  if (o.handle) {
   o.handle.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(k) < 0) return;
    ev.preventDefault();
    ctx.sfx('tick');
    if (k === 'ArrowRight' || k === 'ArrowUp') set(cur + 1, true);
    else set(cur - 1, true);
    
   });
   ctx.drag(o.handle, {
    move: function (px) {
     var n = clamp(Math.round(o.fromPx(px)), o.min, o.max);
     if (n !== cur) set(n, false);
    },
    end: function () { set(cur, true); }
   });
  }
  return { set: set, get: function () { return cur; } };
 }
 /** First input that has two different outputs, or null. */
 function dupInput(rows) {
  for (var i = 0; i < rows.length; i++) {
   for (var j = i + 1; j < rows.length; j++) {
    if (rows[i][0] === rows[j][0] && rows[i][1] !== rows[j][1]) return { x: rows[i][0], a: rows[i][1], b: rows[j][1] };
   }
  }
  return null;
 }
 function repeatedOut(rows) {
  for (var i = 0; i < rows.length; i++) {
   for (var j = i + 1; j < rows.length; j++) {
    if (rows[i][1] === rows[j][1] && rows[i][0] !== rows[j][0]) return rows[i][1];
   }
  }
  return null;
 }
 function why(d) {
  return 'קלט ' + m(num(d.x)) + ' נותן ' + m(num(d.a)) + ' וגם ' + m(num(d.b)) + '.';
 }

 /* ---------- scene 1: arrow diagrams, judge and delete one arrow ---------- */
 var DG = [
  { id: 'A', name: 'א', x0: 274, ins: [1, 2, 3], outs: [2, 4, 6], ar: [[0, 0], [1, 1], [2, 2]] },
  { id: 'B', name: 'ב', x0: 140, ins: [1, 2, 3], outs: [3, 5, 6, 7], ar: [[0, 0], [1, 1], [1, 2], [2, 3]] },
  { id: 'C', name: 'ג', x0: 6, ins: [1, 2, 3], outs: [4, 6], ar: [[0, 0], [1, 0], [2, 1]] }
 ];
 function rowY(count, i) {
  return { 2: [115, 165], 3: [90, 140, 190], 4: [65, 115, 165, 215] }[count][i];
 }
 function arrowScene(ctx) {
  var alive = {}, sel = null, judged = {};
  DG.forEach(function (d) { alive[d.id] = d.ar.map(function () { return true; }); });
  function find(id) { return DG.filter(function (d) { return d.id === id; })[0]; }
  function rowsOf(d) {
   return d.ar.filter(function (_, k) { return alive[d.id][k]; }).map(function (a) { return [d.ins[a[0]], d.outs[a[1]]]; });
  }
  function problem(d) {
   var rows = rowsOf(d), bad = null;
   d.ins.forEach(function (x) {
    var c = rows.filter(function (r) { return r[0] === x; }).length;
    if (c !== 1 && bad === null) bad = { x: x, c: c };
   });
   return bad;
  }
  function diagram(d) {
   var h = '<rect x="' + d.x0 + '" y="30" width="124" height="206" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>'
    + ht(d.x0 + 62, 24, 'דיאגרמה ' + d.name + '׳', 13, PAL.dark)
    + ht(d.x0 + 20, 52, 'קלט', 12) + ht(d.x0 + 104, 52, 'פלט', 12);
   d.ins.forEach(function (v, i) {
    h += mt(d.x0 + 18, rowY(3, i) + 6, String(v), 18) + '<circle cx="' + (d.x0 + 38) + '" cy="' + rowY(3, i) + '" r="6" fill="' + PAL.main + '"/>';
   });
   d.outs.forEach(function (v, i) {
    h += '<circle cx="' + (d.x0 + 88) + '" cy="' + rowY(d.outs.length, i) + '" r="6" fill="' + PAL.good + '"/>'
     + mt(d.x0 + 106, rowY(d.outs.length, i) + 6, String(v), 18);
   });
   d.ar.forEach(function (a, k) {
    if (!alive[d.id][k]) return;
    var on = sel === d.id + k, y1 = rowY(3, a[0]), y2 = rowY(d.outs.length, a[1]);
    h += '<g data-a="' + d.id + k + '" aria-hidden="true" style="cursor:pointer"><line x1="' + (d.x0 + 44) + '" y1="' + y1 + '" x2="' + (d.x0 + 82) + '" y2="' + y2
     + '" stroke="transparent" stroke-width="26"/><line x1="' + (d.x0 + 44) + '" y1="' + y1 + '" x2="' + (d.x0 + 81) + '" y2="' + y2 + '" stroke="'
     + (on ? PAL.warm : PAL.ink) + '" stroke-width="' + (on ? 4 : 2.5) + '" marker-end="url(#' + (on ? 'fnAhSel' : 'fnAh') + ')"/></g>';
   });
   return h;
  }
  function draw() {
   ctx.draw('<defs><marker id="fnAh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + PAL.ink + '"/></marker>'
    + '<marker id="fnAhSel" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + PAL.warm + '"/></marker></defs>'
    + '<rect x="2" y="2" width="398" height="246" rx="16" fill="' + PAL.soft + '" opacity="0.35"/>' + DG.map(diagram).join(''));
   ctx.svg.querySelectorAll('[data-a]').forEach(function (g) {
    g.addEventListener('click', function () { choose(g.getAttribute('data-a')); });
   });
   box.querySelectorAll('[data-a]').forEach(function (b) {
    var d = find(b.getAttribute('data-a').charAt(0)), k = Number(b.getAttribute('data-a').slice(1));
    b.disabled = !alive[d.id][k];
    b.style.opacity = b.disabled ? '0.4' : '1';
    paintSel(b, sel === d.id + k);
   });
  }
  var box = ctx.extra(FOCUS + '<div class="fc" dir="rtl" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'
   + DG.map(function (d) {
    return '<div style="display:flex;flex-direction:column;gap:6px;align-items:stretch">' + judgeHtml(d.id, 'דיאגרמה ' + d.name + '׳')
     + '<div data-chips="' + d.id + '" dir="ltr" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">'
     + d.ar.map(function (a, k) {
      return '<button type="button" data-a="' + d.id + k + '" aria-pressed="false" aria-label="חץ מהקלט ' + d.ins[a[0]] + ' אל הפלט ' + d.outs[a[1]]
       + ' בדיאגרמה ' + d.name + '" style="' + btnStyle() + '">' + bdi(d.ins[a[0]] + ' \u2192 ' + d.outs[a[1]]) + '</button>';
     }).join('') + '</div></div>';
   }).join('') + '</div>');
  ctx.register('judge', box);
  box.querySelectorAll('[data-chips]').forEach(function (c) { arrowNav(c, 'button'); });
  box.querySelectorAll('[data-a]').forEach(function (b) {
   b.addEventListener('click', function () { choose(b.getAttribute('data-a')); });
  });
  function choose(key) {
   sel = sel === key ? null : key;
   draw();
   if (!sel) return;
   var d = find(key.charAt(0)), a = d.ar[Number(key.slice(1))];
   var same = rowsOf(d).filter(function (r) { return r[0] === d.ins[a[0]]; });
   ctx.sfx('tick');
   ctx.note('בדיאגרמה ' + d.name + '׳ מהקלט ' + m(String(d.ins[a[0]])) + ' יוצא' + (same.length === 1 ? ' חץ אחד, אל ' : 'ים ' + same.length + ' חצים: אל ')
    + same.map(function (r) { return m(String(r[1])); }).join(' ואל ') + '. קוראים מהקלט אל הפלט, משמאל לימין.');
  }
  function check() {
   var fixed = DG.every(function (d) { return !problem(d); });
   if (DG.every(function (d) { return judged[d.id]; })) {
    if (fixed) {
     ctx.note('שלושתן פונקציות עכשיו. תיקון חץ אחד הספיק.', 'good');
     ctx.sfx('correct'); ctx.burst(14); ctx.solved();
    } else ctx.note('שפטת נכון. עכשיו תקן את ב׳: בחר חץ אחד ולחץ "מחק את החץ שנבחר".');
   }
  }
  wireJudge(box, function (key, yes) {
   var d = find(key), bad = problem(d), right = yes === !bad;
   ctx.sfx(right ? 'tick' : 'error');
   var rep = repeatedOut(rowsOf(d));
   if (right) judged[key] = true;
   if (right && !bad) ctx.note('דיאגרמה ' + d.name + '׳ היא פונקציה: מכל קלט יוצא חץ אחד.' + (rep === null ? '' : ' שני קלטים מגיעים אל ' + m(String(rep)) + ': מותר.'), 'good');
   else if (right) ctx.note('נכון: מהקלט ' + m(String(bad.x)) + ' יוצאים ' + bad.c + ' חצים. לקלט אחד אסור שני פלטים.', 'good');
   else if (!bad) ctx.note(rep === null ? 'בדוק כל קלט: מכל אחד יוצא חץ אחד.' : 'פלט חוזר מותר: שני קלטים מגיעים אל ' + m(String(rep)) + '. אסור קלט אחד עם שני פלטים.');
   else ctx.note('שים לב לקלט ' + m(String(bad.x)) + ': יוצאים ממנו ' + bad.c + ' חצים. קלט אחד עם שני פלטים אסור, ולכן זו לא פונקציה.');
   check();
   return right;
  });
  ctx.button('מחק את החץ שנבחר', function () {
   if (!sel) { ctx.note('קודם בחר חץ: לחץ עליו בתרשים או בכפתור שמתחת לדיאגרמה.'); return; }
   var d = find(sel.charAt(0)), a = d.ar[Number(sel.slice(1))];
   alive[d.id][Number(sel.slice(1))] = false;
   sel = null; draw(); ctx.sfx('click');
   var bad = problem(d);
   if (!bad) ctx.note('מחקת חץ, ועכשיו מכל קלט בדיאגרמה ' + d.name + '׳ יוצא חץ אחד בדיוק: זו פונקציה.', 'good');
   else if (bad.c === 0) ctx.note('מהקלט ' + m(String(bad.x)) + ' לא נשאר אף חץ. לכל קלט צריך פלט אחד. לחץ "שחזר" ומחק חץ אחר.');
   else ctx.note('עדיין יוצאים ' + bad.c + ' חצים מהקלט ' + m(String(bad.x)) + '. מחק את החץ המיותר.');
   if (a) check();
  }, { id: 'delBtn', target: 'delBtn' });
  ctx.button('שחזר את כל החצים', function () {
   DG.forEach(function (d) { alive[d.id] = d.ar.map(function () { return true; }); });
   sel = null; draw(); ctx.sfx('click');
   ctx.note('כל החצים חזרו. שפוט כל דיאגרמה ותקן את ב׳.');
  }, { ghost: true });
  draw();
  ctx.note('שפוט כל דיאגרמה בכפתורים, ואז מחק חץ אחד כדי שב׳ תהפוך לפונקציה. אפשר לעבור בין החצים עם מקשי החצים, Tab ו־Enter.');
 }

 /* ---------- tables ---------- */
 function tableSvg(rows, sel) {
  var n = rows.length, dup = dupInput(rows);
  function cx(i) { return 201 + (i - (n - 1) / 2) * 78; }
  var h = mt(20, 47, 'x', 18, PAL.main) + mt(20, 87, 'y', 18, PAL.main);
  rows.forEach(function (r, i) {
   var bad = dup && r[0] === dup.x, on = i === sel;
   [0, 1].forEach(function (k) {
    h += '<rect x="' + (cx(i) - 35) + '" y="' + (20 + 40 * k) + '" width="70" height="40" fill="' + (bad ? '#fde8ec' : k ? PAL.warmSoft : PAL.soft)
     + '" stroke="' + (on ? PAL.warm : bad ? BAD : PAL.line) + '" stroke-width="' + (on ? 4 : 1.5) + '"/>'
     + mt(cx(i), 47 + 40 * k, num(r[k]), 20, PAL.ink);
   });
  });
  return h;
 }
 function tableScene(ctx) {
  var rows = [[1, 4], [2, 4], [3, 6], [1, 7]], sel = 3, done = { t: false, v1: false, v2: false };
  var box = ctx.extra(FOCUS + '<div class="fc" dir="rtl" style="display:flex;flex-direction:column;gap:8px">'
   + '<div data-chips dir="ltr" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">'
   + rows.map(function (r, i) {
    return '<button type="button" data-r="' + i + '" aria-pressed="false" style="' + btnStyle() + '"></button>';
   }).join('') + '</div>'
   + stepHtml('y', '\u2212', '+', 'הקטן את הפלט של השורה שנבחרה ב־1', 'הגדל את הפלט של השורה שנבחרה ב־1')
   + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">' + judgeHtml('t', 'הטבלה') + judgeHtml('v1', 'לכל תלמיד חודש לידה')
   + judgeHtml('v2', 'לכל חודש התלמיד שנולד בו') + '</div></div>');
  ctx.register('judge', box);
  arrowNav(box.querySelector('[data-chips]'), 'button');
  function isFn() { return !dupInput(rows); }
  function paint() {
   ctx.draw('<rect x="2" y="2" width="398" height="106" rx="14" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>' + tableSvg(rows, sel));
   box.querySelectorAll('[data-r]').forEach(function (b) {
    var i = Number(b.getAttribute('data-r'));
    b.innerHTML = 'שורה ' + (i + 1) + ': ' + bdi(num(rows[i][0]) + ' \u2192 ' + num(rows[i][1]));
    b.setAttribute('aria-label', 'שורה ' + (i + 1) + ', קלט ' + rows[i][0] + ', פלט ' + rows[i][1]);
    paintSel(b, i === sel);
   });
   box.querySelector('[data-val]').textContent = num(rows[sel][1]);
  }
  function check() {
   if (done.t && done.v1 && done.v2 && isFn()) {
    ctx.note('הטבלה מתוקנת: לכל קלט פלט אחד.', 'good');
    ctx.sfx('correct'); ctx.burst(14); ctx.solved();
   } else if (done.t && done.v1 && done.v2) ctx.note('שפטת נכון. עכשיו תקן את הטבלה: בחר שורה ושנה את הפלט שלה.');
  }
  box.querySelectorAll('[data-r]').forEach(function (b) {
   b.addEventListener('click', function () { sel = Number(b.getAttribute('data-r')); ctx.sfx('tick'); paint(); });
  });
  function bump(d) {
   rows[sel][1] = clamp(rows[sel][1] + d, -9, 9);
   ctx.sfx('tick'); paint();
   var dp = dupInput(rows);
   if (dp) ctx.note('בטבלה ' + why(dp) + ' שנה פלט של אחת משתי השורות עם הקלט הזה.');
   else ctx.note('עכשיו לכל קלט יש פלט אחד בלבד: הטבלה היא פונקציה.', 'good');
   check();
  }
  box.querySelector('[data-dn]').addEventListener('click', function () { bump(-1); });
  box.querySelector('[data-up]').addEventListener('click', function () { bump(1); });
  wireJudge(box, function (key, yes) {
   var right, dp = dupInput(rows);
   if (key === 't') {
    right = yes === !dp;
    if (right) ctx.note(dp ? 'נכון: ' + why(dp) + ' קלט אחד עם שני פלטים אסור.' : 'הטבלה כבר פונקציה, כי לכל קלט פלט אחד.', 'good');
    else if (dp) ctx.note('בדוק את הקלט ' + m(String(dp.x)) + ': ' + why(dp) + ' פלט חוזר מותר, אבל קלט עם שני פלטים אסור.');
    else ctx.note('בטבלה הזאת לכל קלט פלט אחד. פלט שחוזר מותר.');
   } else {
    right = key === 'v1' ? yes : !yes;
    if (key === 'v1') ctx.note(right ? 'לכל תלמיד חודש אחד: זו פונקציה. פלט חוזר מותר.' : 'פלט חוזר מותר: כמה תלמידים באותו חודש זה בסדר. זו פונקציה.', right ? 'good' : undefined);
    else ctx.note(right ? 'נכון: לקלט ״חודש״ יש כמה פלטים, כי בחודש נולדו כמה תלמידים.' : 'לקלט ״חודש״ יש כמה פלטים, כי בחודש נולדו כמה תלמידים. הקלט קובע; הפלט תלוי בו.', right ? 'good' : undefined);
   }
   ctx.sfx(right ? 'tick' : 'error');
   if (right) { done[key] = true; check(); }
   return right;
  });
  paint();
  ctx.note('שפוט את הטבלה ואת התיאורים, ואז תקן בכפתורי ' + m('\u2212') + ' ו־' + m('+') + '. בין שורות עוברים עם מקשי החצים.');
 }

 /* ---------- graphs and the vertical line ---------- */
 var GX0 = 50, GU = 80, GY0 = 262, GV = 38;
 function gx(v) { return GX0 + GU * v; }
 function gy(v) { return GY0 - GV * v; }
 function graphBase() {
  var h = '<rect x="2" y="2" width="398" height="296" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>', i;
  for (i = 0; i <= 4; i++) h += '<line x1="' + gx(i) + '" y1="34" x2="' + gx(i) + '" y2="' + GY0 + '" stroke="' + PAL.line + '" stroke-width="0.8"/>' + mt(gx(i), GY0 + 18, String(i), 13, MUTED);
  for (i = 1; i <= 6; i++) h += '<line x1="' + GX0 + '" y1="' + gy(i) + '" x2="' + gx(4) + '" y2="' + gy(i) + '" stroke="' + PAL.line + '" stroke-width="0.8"/>' + mt(GX0 - 8, gy(i) + 4, String(i), 13, MUTED, 'end');
  return h + '<path d="M' + GX0 + ' ' + GY0 + ' H384 M' + GX0 + ' ' + GY0 + ' V26" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
   + '<path d="M378 258 L384 262 L378 266 M46 32 L50 26 L54 32" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>' + mt(390, 267, 'x', 16) + mt(66, 28, 'y', 16);
 }
 function graphPoints(pts, line, extra) {
  var h = extra || '';
  pts.forEach(function (p) {
   var hit = line !== null && p[0] === line;
   h += '<circle cx="' + gx(p[0]) + '" cy="' + gy(p[1]) + '" r="8" fill="' + (hit ? BAD : PAL.warm) + '" stroke="#fff" stroke-width="2.5"/>'
    + mt(gx(p[0]) + 13, gy(p[1]) - 10, '(' + p[0] + ', ' + p[1] + ')', 14, PAL.ink, 'start');
  });
  return h;
 }
 var GB = [[2, 1], [2, 4], [3, 5]];
 function graphQuizPicture(ctx) {
  ctx.draw(graphBase() + '<line x1="' + gx(2) + '" y1="34" x2="' + gx(2) + '" y2="' + GY0 + '" stroke="' + PAL.dark + '" stroke-width="3" stroke-dasharray="7 5"/>' + graphPoints(GB, 2));
 }
 function graphScene(ctx) {
  var G = { A: [[0, 1], [1, 3], [2, 5]], B: GB.map(function (p) { return p.slice(); }) };
  var alive = { A: [true, true, true], B: [true, true, true] }, cur = 'A', judged = {}, hit2 = false, selPt = null, line = 0;
  function live(g) { return G[g].filter(function (_, i) { return alive[g][i]; }); }
  function isFn(g) { return !dupInput(live(g)); }
  ctx.draw(graphBase() + '<g id="gPts"></g><g id="gLine" tabindex="0" role="slider" aria-label="ישר אנכי; גרירה, כפתורים או מקשי חצים" aria-valuemin="0" aria-valuemax="4" aria-valuenow="0" style="cursor:ew-resize">'
   + '<rect x="-24" y="26" width="48" height="240" fill="transparent"/><line x1="0" y1="34" x2="0" y2="' + GY0 + '" stroke="' + PAL.dark + '" stroke-width="3" stroke-dasharray="7 5"/></g>');
  var box = ctx.extra(FOCUS + '<div class="fc" dir="rtl" style="display:flex;flex-direction:column;gap:8px">'
   + stepHtml('x', '◀', '▶', 'הזז את הישר האנכי שמאלה', 'הזז את הישר האנכי ימינה')
   + '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">' + judgeHtml('A', 'גרף א׳') + judgeHtml('B', 'גרף ב׳') + '</div>'
   + '<div data-chips dir="ltr" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">'
   + [0, 1, 2].map(function (i) { return '<button type="button" data-p="' + i + '" aria-pressed="false" style="' + btnStyle() + '"></button>'; }).join('') + '</div></div>');
  ctx.register('judge', box);
  arrowNav(box.querySelector('[data-chips]'), 'button');
  function count() { return live(cur).filter(function (p) { return p[0] === line; }).length; }
  function paint() {
   var pts = live(cur);
   var seg = cur === 'A' && pts.length > 1 ? '<line x1="' + gx(pts[0][0]) + '" y1="' + gy(pts[0][1]) + '" x2="' + gx(pts[pts.length - 1][0]) + '" y2="' + gy(pts[pts.length - 1][1])
    + '" stroke="' + PAL.main + '" stroke-width="2.5"/>' : '';
   ctx.el('gPts').innerHTML = graphPoints(pts, line, seg);
   box.querySelectorAll('[data-p]').forEach(function (b) {
    var i = Number(b.getAttribute('data-p')), p = G[cur][i];
    b.innerHTML = bdi('(' + p[0] + ', ' + p[1] + ')');
    b.setAttribute('aria-label', 'נקודה ' + p[0] + ' ו־' + p[1] + ' בגרף ' + (cur === 'A' ? 'א׳' : 'ב׳'));
    b.disabled = !alive[cur][i];
    b.style.opacity = b.disabled ? '0.4' : '1';
    paintSel(b, selPt === i);
   });
   var n = count();
   ctx.caption('הישר ' + m('x = ' + line) + ' חותך את הגרף ' + (n === 0 ? 'באף נקודה' : n === 1 ? 'בנקודה אחת' : 'ב־' + m(String(n)) + ' נקודות'));
  }
  function check() {
   if (judged.A && judged.B && isFn('A') && isFn('B')) {
    ctx.note('שני הגרפים פונקציות עכשיו. תיקון נקודה אחת הספיק.', 'good');
    ctx.sfx('correct'); ctx.burst(14); ctx.solved();
   } else if (judged.A && judged.B) ctx.note('שפטת נכון. עכשיו תקן את גרף ב׳: בחר נקודה ולחץ "מחק את הנקודה שנבחרה".');
  }
  var s = slider(ctx, {
   handle: ctx.el('gLine'), box: box, min: 0, max: 4, start: 0,
   px: gx, fromPx: function (px) { return (px - GX0) / GU; },
   text: function (v) { return 'x = ' + v; },
   onChange: function (v, acted) {
    line = v; paint();
    if (cur === 'B' && count() >= 2) {
     hit2 = true;
     if (acted) ctx.note('הישר ' + m('x = ' + v) + ' חותך פעמיים, בגובה ' + m
(String(heights(v)[0])) + ' ובגובה ' + m(String(heights(v)[1])) + '. קלט אחד עם שני פלטים.');
    }
   }
  });
  function heights(v) { return live('B').filter(function (p) { return p[0] === v; }).map(function (p) { return p[1]; }); }
  box.querySelectorAll('[data-p]').forEach(function (b) {
   b.addEventListener('click', function () {
    var i = Number(b.getAttribute('data-p'));
    selPt = selPt === i ? null : i; ctx.sfx('tick'); paint();
   });
  });
  function show(g) {
   cur = g; selPt = null; paint();
   ctx.note(g === 'A' ? 'גרף א׳: הזז את הישר האנכי ובדוק כמה פעמים הוא חותך.' : 'גרף ב׳: האם יש מקום שבו הישר האנכי חותך פעמיים?');
   ['gA', 'gB'].forEach(function (id) { paintSel(ctx.el(id), id === 'g' + g); });
  }
  ctx.button('גרף א׳', function () { show('A'); }, { id: 'gA' });
  ctx.button('גרף ב׳', function () { show('B'); }, { id: 'gB' });
  ctx.button('מחק את הנקודה שנבחרה', function () {
   if (selPt === null) { ctx.note('קודם בחר נקודה בכפתורים שמתחת לשיפוט.'); return; }
   alive[cur][selPt] = false; selPt = null; ctx.sfx('click'); paint();
   if (cur === 'B' && isFn('B')) ctx.note('מחקת נקודה, ועכשיו אין שתי נקודות עם אותו ' + m('x') + ': גרף ב׳ הוא פונקציה.', 'good');
   else ctx.note('הנקודה נמחקה. בדוק אם הישר האנכי עדיין חותך פעמיים.');
   check();
  }, { id: 'delPt' });
  wireJudge(box, function (key, yes) {
   var right = yes === isFn(key);
   if (right && key === 'B' && !isFn('B') && !hit2) {
    ctx.note('כמעט: קודם הזז את הישר עד שהוא חותך את ב׳ פעמיים.');
    return false;
   }
   ctx.sfx(right ? 'tick' : 'error');
   if (key === 'A') ctx.note(right ? 'בגרף א׳ כל ישר אנכי חותך פעם אחת לכל היותר: לכל קלט פלט אחד.' : 'אף ישר אנכי לא חותך את א׳ פעמיים: זו פונקציה.', right ? 'good' : undefined);
   else if (right && !isFn('B')) ctx.note('נכון: הישר ' + m('x = 2') + ' חותך את גרף ב׳ בשתי נקודות. קלט אחד עם שני פלטים אסור.', 'good');
   else if (right) ctx.note('גרף ב׳ כבר פונקציה: אף ישר אנכי לא חותך אותו פעמיים.', 'good');
   else if (!isFn('B')) ctx.note('הישר ' + m('x = 2') + ' חותך ב־' + m('2') + ' נקודות, ולכן לקלט ' + m('2') + ' יש שני פלטים. רציפות לא קובעת.');
   else ctx.note('בגרף ב׳ אחרי התיקון אין שתי נקודות על אותו ישר אנכי, ולכן זו פונקציה.');
   if (right) { judged[key] = true; check(); }
   return right;
  });
  s.set(0, false);
  show('A');
  ctx.note('שפוט את שני הגרפים. הזז את הישר האנכי בגרירה, בכפתורי ◀ ▶ או במקשי החצים, ובחר גרף בכפתורים.');
 }

 /* ---------- expression and the roles of x and y ---------- */
 function exprScene(ctx) {
  var mode = 'lin', restrict = false, seenLin = false, seenSq = false, fin = false, x = 0;
  var X0 = 36, X1 = 366;
  function px(v) { return X0 + (X1 - X0) * v / 9; }
  var h = '<rect x="2" y="2" width="398" height="226" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>'
   + '<line x1="' + X0 + '" y1="26" x2="' + X1 + '" y2="26" stroke="' + PAL.line + '" stroke-width="3" stroke-linecap="round"/>', i;
  for (i = 0; i <= 9; i++) h += '<line x1="' + px(i) + '" y1="21" x2="' + px(i) + '" y2="31" stroke="' + PAL.ink + '" stroke-width="1.2"/>' + mt(px(i), 15, String(i), 11, MUTED);
  ctx.draw(h + '<g id="eOut"></g><g id="eCard" tabindex="0" role="slider" aria-label="הקלט x; גרירה, כפתורים או מקשי חצים" aria-valuemin="0" aria-valuemax="9" aria-valuenow="0" style="cursor:grab">'
   + '<rect x="-26" y="32" width="52" height="52" rx="12" fill="' + PAL.main + '"/><text id="eCardV" x="0" y="66" direction="ltr" font-family="Secular One, sans-serif" font-size="24" fill="#fff" text-anchor="middle">0</text></g>');
  var box = ctx.extra(FOCUS + '<div class="fc">' + stepHtml('x', '\u2212', '+', 'הקטן את הקלט ב־1', 'הגדל את הקלט ב־1') + '</div>');
  ctx.register('stepper', box);
  function outs(v) {
   if (mode === 'lin') return [2 * v + 1];
   var r = Math.round(Math.sqrt(v));
   if (r * r !== v) return [];
   return r === 0 ? [0] : restrict ? [r] : [r, -r];
  }
  function redraw() {
   var o = outs(x), ys = o.length === 2 ? [118, 168] : [143], g = '';
   g += '<circle cx="80" cy="143" r="26" fill="#fff" stroke="' + PAL.main + '" stroke-width="3"/>' + mt(80, 151, num(x), 22, PAL.dark)
    + ht(80, 192, 'קלט, בלתי תלוי', 12, PAL.dark) + ht(318, 206, 'פלט, תלוי', 12, PAL.dark)
    + mt(200, 132, mode === 'lin' ? 'y = 2x + 1' : 'x = y\u00B2' + (restrict ? ', y \u2265 0' : ''), 17, PAL.ink)
    + '<path d="M114 143 H276 M268 137 L278 143 L268 149" fill="none" stroke="' + PAL.dark + '" stroke-width="2.5"/>';
   o.forEach(function (y, k) {
    g += '<circle cx="318" cy="' + ys[k] + '" r="24" fill="' + PAL.warmSoft + '" stroke="' + (o.length === 2 ? BAD : PAL.warm) + '" stroke-width="3"/>' + mt(318, ys[k] + 8, num(y), 21, PAL.ink);
   });
   if (!o.length) g += mt(318, 150, '\u00B1\u221A' + x, 20, PAL.ink);
   ctx.el('eOut').innerHTML = g;
   ctx.el('eCardV').textContent = num(x);
  }
  function check() {
   if (fin || !(seenLin && seenSq && restrict)) return;
   fin = true;
   ctx.note('נכון! עם ' + m('y \u2265 0') + ' לקלט ' + m('4') + ' יש פלט אחד, ' + m('2') + '. בלי ההגבלה ' + m('x = y\u00B2') + ' אינה פונקציה של ' + m('x') + '.', 'good');
   ctx.sfx('correct'); ctx.burst(14); ctx.solved();
  }
  function update(v, acted) {
   x = v; redraw();
   var o = outs(v);
   ctx.caption(mode === 'lin' ? m('x = ' + v) + ' · ' + m('y = 2 \u00B7 ' + v + ' + 1 = ' + (2 * v + 1)) : m('x = ' + v) + ' · ' + (o.length ? m(o.map(function (y) { return 'y = ' + num(y); }).join(', ')) : m('y = \u00B1\u221A' + v)));
   if (!acted) return;
   if (mode === 'lin') {
    if (v === 3) { seenLin = true; ctx.note('עבור ' + m('x = 3') + ' מתקבל ' + m('y = 2 \u00B7 3 + 1 = 7') + '. הקלט קובע; הפלט תלוי בו. עכשיו עבור ל־' + m('x = y\u00B2') + '.'); }
    else ctx.note(seenLin ? 'הקלט ' + m('x = ' + v) + ' נותן פלט אחד: ' + m('y = ' + (2 * v + 1)) + '.' : 'הצב ' + m('x = 3') + ' ובדוק איזה פלט מתקבל.');
   } else if (o.length === 2) {
    seenSq = true;
    ctx.note('עבור ' + m('x = ' + v) + ' מתקבלים ' + m('y = ' + o[0]) + ' וגם ' + m('y = ' + num(o[1])) + ': קלט אחד עם שני פלטים. לחץ "הגבל" כדי לתקן.');
   } else if (o.length === 0) ctx.note('עבור ' + m('x = ' + v) + ' הערכים של ' + m('y') + ' אינם שלמים. נסה ' + m('x = 4') + '.');
   else ctx.note('עבור ' + m('x = ' + v) + (restrict ? ' נשאר פלט אחד.' : ' יש פלט אחד, אבל נסה קלט שיש לו שורש שלם, כמו ' + m('4') + '.'));
   check();
  }
  var sl = slider(ctx, {
   handle: ctx.el('eCard'), box: box, min: 0, max: 9, start: 0, px: px,
   fromPx: function (p) { return (p - X0) / (X1 - X0) * 9; }, text: function (v) { return 'x = ' + v; }, onChange: update
  });
  var resBtn;
  function setMode(next) {
   mode = next; resBtn.hidden = mode !== 'sq';
   ['eLin', 'eSq'].forEach(function (id) { paintSel(ctx.el(id), id === (mode === 'lin' ? 'eLin' : 'eSq')); });
   sl.set(sl.get(), true);
  }
  ctx.button(m('y = 2x + 1'), function () { setMode('lin'); }, { id: 'eLin' });
  ctx.button(m('x = y\u00B2'), function () { setMode('sq'); }, { id: 'eSq' });
  resBtn = ctx.button('הגבל: ' + m('y \u2265 0'), function (b) {
   restrict = !restrict; paintSel(b, restrict); ctx.sfx('click');
   sl.set(sl.get(), true);
   if (!restrict) ctx.note('ההגבלה בוטלה, ולקלט ' + m('4') + ' יש שוב שני פלטים.');
   check();
  }, { id: 'eRes' });
  resBtn.hidden = true;
  paintSel(resBtn, false);
  setMode('lin');
  sl.set(0, false);
  ctx.note('הזז את ' + m('x') + ' בגרירה, בכפתורים או במקשי החצים. התחל ב־' + m('y = 2x + 1') + ' והצב ' + m('x = 3') + '.');
 }
 
var steps = [
  {
   mode: 'intro', tA: 'בודק ההתאמות', sub: 'לכל קלט פלט אחד: בתרשים, בטבלה, בגרף ובביטוי.',
   tip: 'שלום, אני אליהו. לכל תלמיד חודש לידה אחד. זו פונקציה. בוא נבדוק התאמות נוספות.',
   emoji: '🔍', eq: m('x \u2192 y'),
   note: 'שני קלטים רשאים לתת אותו פלט. קלט אחד עם שני פלטים אסור.',
   cue: 'מוכן לבדוק?', btn: 'בוא נתחיל ←'
  },
  {
   mode: 'scene', tA: 'תרשימי חצים', sub: 'שפוט שלוש דיאגרמות, ואז מחק חץ אחד כדי שב׳ תהיה פונקציה.',
   tip: 'קוראים מהקלט אל הפלט. ספור חצים שיוצאים מכל קלט.',
   aspect: [402, 250], alt: 'שלוש דיאגרמות חיצים, קלטים משמאל ופלטים מימין',
   cue: 'שפוט את שלוש הדיאגרמות ותקן את ב׳', cueDone: 'אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'judge', text: 'בחר "פונקציה" או "לא פונקציה" מתחת לכל דיאגרמה.' }, setup: arrowScene
  },
  {
   mode: 'quiz', tA: 'רשימת זוגות', sub: 'הזוגות ' + m('(1, 4), (2, 4), (3, 6), (1, 7)') + ' (קלט, פלט). האם זו פונקציה?',
   tip: 'בדוק כל קלט: פלט אחד או שניים?', btn: 'המשך ←',
   win: 'בדיוק. קלט עם שני פלטים פוסל, ופלט חוזר לא.', wrongSay: 'חפש קלט שמופיע עם שני פלטים.',
   opts: [
    { t: 'לא, כי הקלט ' + m('1') + ' מופיע עם ' + m('4') + ' ועם ' + m('7'), c: true, f: 'הקלט ' + m('1') + ' נותן ' + m('4') + ' וגם ' + m('7') + ': קלט אחד עם שני פלטים. הפלט החוזר ' + m('4') + ' לא מפריע.' },
    { t: 'כן, כי הפלט ' + m('4') + ' חוזר', f: 'פלט חוזר מותר; קלט אחד עם שני פלטים אסור. הקלט ' + m('1') + ' מופיע עם ' + m('4') + ' ועם ' + m('7') + '.' },
    { t: 'לא, כי הפלט ' + m('4') + ' חוזר', f: 'המסקנה נכונה והנימוק שגוי: פלט חוזר מותר. הבעיה: הקלט ' + m('1') + ' נותן ' + m('4') + ' וגם ' + m('7') + '.' },
    { t: 'כן, כי כל קלט מופיע', f: 'לא מספיק שכל קלט מופיע: צריך פלט אחד לכל קלט, והקלט ' + m('1') + ' מופיע עם ' + m('4') + ' ועם ' + m('7') + '.' }
   ],
   hints: ['הקלט הוא המספר הראשון בכל זוג.', 'האם יש מספר ראשון שמופיע בשני זוגות?']
  },
  {
   mode: 'scene', tA: 'טבלה ותיאור מילולי', sub: 'שפוט טבלה ושני תיאורים, ותקן שורה אחת בטבלה בכפתורי ' + m('\u2212') + ' ו־' + m('+') + '.',
   tip: 'הקלט קובע והפלט תלוי בו. מצא קלט שמופיע פעמיים עם פלטים שונים.',
   aspect: [402, 110], alt: 'טבלה של קלטים ופלטים',
   cue: 'שפוט ותקן שורה אחת', cueDone: 'אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'judge', text: 'שפוט את הטבלה ואת שני התיאורים, ואז תקן.' }, setup: tableScene
  },
  {
   mode: 'quiz', tA: 'טבלה עם פלט קבוע', sub: 'בטבלה כל הפלטים הם ' + m('5') + ', והקלטים הם ' + m('0, 1, 2, 3') + '. האם זו פונקציה?',
   tip: 'שאל רק דבר אחד: לכל קלט, כמה פלטים יש?', btn: 'המשך ←',
      win: 'בדיוק. פלט קבוע הוא פונקציה, כי לכל קלט פלט אחד.', wrongSay: 'ההגדרה מדברת על כמה פלטים יש לכל קלט.',
   opts: [
    { t: 'כן, כי לכל קלט יש פלט אחד', c: true, f: 'לכל קלט פלט אחד, ' + m('5') + '. זו פונקציה.' },
    { t: 'לא, כי כל הפלטים שווים', f: 'פלט חוזר מותר. ארבעה קלטים יכולים להגיע לאותו פלט.' },
    { t: 'לא, כי הפלט לא משתנה', f: 'אין דרישה שהפלט ישתנה, רק פלט אחד לכל קלט.' },
    { t: 'תלוי בנוסחה', f: 'ההגדרה מספיקה: לכל קלט פלט אחד. אין צורך בנוסחה.' }
   ],
   hints: ['בדוק כל קלט בנפרד: כמה פלטים יש לו?', 'האם אחד הקלטים מופיע עם שני פלטים שונים?']
  },
  {
   mode: 'scene', tA: 'גרף והישר האנכי', sub: 'הזז ישר אנכי על שני גרפים. אם הוא חותך פעמיים, זו לא פונקציה.',
   tip: 'ישר אנכי שחותך את הגרף בשתי נקודות מראה קלט אחד עם שני פלטים.',
   aspect: [402, 300], alt: 'צירים, נקודות וישר אנכי מקווקו שמזיזים',
   cue: 'שפוט שני גרפים ותקן נקודה', cueDone: 'אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'stepper', text: 'אפשר להזיז את הישר האנכי בכפתורי ◀ ▶ או במקשי החצים.' }, setup: graphScene
  },
  {
   mode: 'quiz', tA: 'מבחן הישר האנכי', sub: 'ישר אנכי חותך גרף בשתי נקודות. האם הגרף מייצג פונקציה?',
   tip: 'שתי נקודות על אותו ישר אנכי הן שני פלטים לאותו קלט.', btn: 'המשך ←',
   aspect: [402, 300], alt: 'ישר אנכי חותך שתי נקודות באותו קלט', setup: graphQuizPicture,
   win: 'בדיוק. חיתוך כפול: לקלט אחד שני פלטים.', wrongSay: 'מה מייצגות שתי נקודות על אותו ישר אנכי?',
   opts: [
    { t: 'לא, כי לקלט אחד יש שני פלטים', c: true, f: 'שתי הנקודות על ישר אנכי הן שני פלטים לאותו קלט. זה פוסל.' },
    { t: 'כן, כי הגרף רציף', f: 'רציפות לא קובעת. לקלט ' + m('2') + ' יש כאן שני פלטים.' },
    { t: 'כן, כי יש שתי נקודות', f: 'שתי נקודות על אותו ישר אנכי: אותו קלט, שני פלטים.' },
    { t: 'אי אפשר לדעת', f: 'אפשר: ישר אנכי שחותך פעמיים מראה שזו לא פונקציה.' }
   ],
   hints: ['ישר אנכי עובר דרך קלט אחד.', 'כל נקודה על הישר היא פלט של אותו קלט.']
  },
  {
   mode: 'scene', tA: 'ביטוי, תלוי ובלתי תלוי', sub: 'הצב ערכים וגלה מתי ביטוי אינו פונקציה של ' + m('x') + '.',
   tip: 'הקלט קובע; הפלט תלוי בו. נסה ' + m('x = 3') + ' ואז עבור לביטוי השני.',
   aspect: [402, 230], alt: 'ציר מספרים, כרטיס קלט להזזה, ביטוי ופלט',
   cue: 'מצא את הפלט ותקן את הביטוי השני', cueDone: 'הבנת. אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'stepper', text: 'הזז את ' + m('x') + ' בכפתורים או במקשי החצים.' }, setup: exprScene
  },
  {
   mode: 'quiz', tA: 'מי הקלט?', sub: 'בהתאמה ״שעה ← אורך הצל״ בודקים כמה ארוך הצל בכל שעה. מה הקלט ומה הפלט?',
   tip: 'הקלט קובע; הפלט תלוי בו. מה קובע מה?', btn: 'לסיכום ←',
   win: 'בדיוק. השעה קובעת את אורך הצל, ולכל שעה אורך צל אחד.', wrongSay: 'חשוב מי קובע ומי תלוי.',
   opts: [
    { t: 'הקלט הוא השעה והפלט הוא אורך הצל', c: true, f: 'השעה קובעת, ולכל שעה אורך צל אחד. לכן השעה היא הקלט, אורך הצל הפלט.' },
    { t: 'הקלט הוא אורך הצל והפלט הוא השעה', f: 'זו קריאה הפוכה. קוראים מהקלט אל הפלט: השעה קובעת את אורך הצל, ולא להפך.' },
    { t: 'שניהם בלתי תלויים', f: 'רק הקלט בלתי תלוי. אורך הצל תלוי בשעה.' },
    { t: 'השעה תלויה באורך הצל', f: 'הקלט קובע; הפלט תלוי בו. אורך הצל לא קובע מה השעה, אלא השעה קובעת את אורך הצל.' }
   ],
   hints: ['מי משתנה בעצמו, ומי משתנה בעקבותיו?', 'הצל מתקצר ומתארך כשהשעה משתנה.']
  },
  {
   mode: 'finish', tA: 'סיימת את בודק ההתאמות', sub: 'לכל קלט פלט אחד: בתרשים, בטבלה, בגרף ובביטוי.',
   tip: 'כל הכבוד. אתה יודע לשפוט התאמה ולתקן אותה.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
   finalLead: 'לכל קלט פלט אחד.',
   formula: 'קלט אחד, פלט אחד: ' + m('x \u2192 y')
  }
 ];

 window.NoamGame.boot({
  slug: 'function-concept-grade8', mascot: 'אליהו', steps: steps,
  skills: [
   { step: 2, name: 'קלט עם שני פלטים', math: '(1, 4), (1, 7)' },
   { step: 4, name: 'פלט חוזר מותר', math: 'x \u2192 5' },
   { step: 6, name: 'מבחן הישר האנכי', math: 'x = 2' },
   { step: 8, name: 'תלוי ובלתי תלוי', math: 'x \u2192 y' }
  ],
  bonus: {
   label: 'מחולל התאמות', closeLabel: 'סגור את המחולל', hint: 'קבל התאמה חדשה ושפוט: פונקציה או לא.',
   setup: function (box, ctx) {
    var rows = [], dup = null;
    box.innerHTML = '<div class="bTitle">מחולל התאמות</div><div class="bSub">האם ההתאמה היא פונקציה?</div>'
     + '<div class="bChip" data-view dir="ltr" style="flex-wrap:wrap;justify-content:center"></div>'
     + '<div class="bOk" data-ok hidden aria-live="polite"></div>'
     + '<button type="button" class="bDice" data-v="yes" style="min-height:44px;min-width:44px">פונקציה</button>'
     + '<button type="button" class="bDice" data-v="no" style="min-height:44px;min-width:44px">לא פונקציה</button>'
     + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">התאמה חדשה ↻</button>';
    function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
    function roll() {
     var n = rnd(3, 4), xs = [];
     while (xs.length < n) { var v = rnd(-9, 9); if (xs.indexOf(v) < 0) xs.push(v); }
     rows = xs.map(function (x) { return [x, rnd(-9, 9)]; });
     if (Math.random() < 0.5) {
      var pick = rows[rnd(0, n - 1)], y2 = rnd(-9, 9);
      if (y2 === pick[1]) y2 = pick[1] === 9 ? 8 : pick[1] + 1;
      rows.push([pick[0], y2]);
     } else if (Math.random() < 0.5) rows[1][1] = rows[0][1];
     rows.sort(function () { return Math.random() - 0.5; });
     dup = dupInput(rows);
     box.querySelector('[data-view]').innerHTML = rows.map(function (r) { return bdi('(' + num(r[0]) + ', ' + num(r[1]) + ')'); }).join(' ');
     box.querySelector('[data-ok]').hidden = true;
    }
    box.querySelectorAll('[data-v]').forEach(function (b) {
     b.addEventListener('click', function () {
      var right = (b.getAttribute('data-v') === 'yes') === !dup, note = box.querySelector('[data-ok]');
      note.hidden = false; ctx.sfx(right ? 'correct' : 'error');
      note.style.color = right ? PAL.good : BAD;
      if (dup) note.innerHTML = (right ? 'נכון! ' : 'לא בדיוק. ') + 'הקלט ' + bdi(num(dup.x)) + ' נותן ' + bdi(num(dup.a)) + ' וגם ' + bdi(num(dup.b)) + '.';
      else note.innerHTML = (right ? 'נכון! ' : 'לא בדיוק. ') + 'לכל קלט יש פלט אחד, ולכן זו פונקציה. פלט שחוזר מותר.';
     });
    });
    box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
    roll();
   }
  }
 });
}());
