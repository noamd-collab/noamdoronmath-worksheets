/** סימון פונקציה: הסוגריים הם קלט, לא כפל. קוראים את הסימון, מציבים בחריץ (גם שלילי), מוצאים קלט מפלט וקוראים מגרף. */
(function () {
 'use strict';
 var m = window.NoamGame.m;
 var PAL = window.NoamGame.palette;
 var IN = '#1d4ed8', OUT = '#b45309', MUTED = '#475569', BAD = '#b91c1c';
 function num(v) { return v < 0 ? '\u2212' + Math.abs(v) : String(v); }
 function par(v) { return v < 0 ? '(' + num(v) + ')' : String(v); }
 function term(b) { return b < 0 ? ' \u2212 ' + Math.abs(b) : ' + ' + b; }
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
 var FOCUS = '<style>.fc button:focus-visible,.fc [tabindex]:focus-visible,#sceneSvg [tabindex]:focus-visible{outline:3px solid #b45309;outline-offset:2px}.fc button{min-height:44px;min-width:44px}.fc button:disabled{opacity:.45;cursor:not-allowed}</style>';
 function paintSel(b, on) {
  b.setAttribute('aria-pressed', String(!!on));
  b.style.background = on ? PAL.warmSoft : PAL.soft;
  b.style.borderColor = on ? PAL.warm : PAL.main;
 }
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
 function stepHtml(name, dnAria, upAria) {
  return '<div class="stepper" dir="ltr" style="align-self:stretch"><div class="unit" dir="ltr">'
   + '<bdi class="math var" dir="ltr">' + name + '</bdi>'
   + '<button type="button" data-dn aria-label="' + dnAria + '">\u2212</button>'
   + '<bdi class="var math" dir="ltr" data-val aria-live="polite" style="min-width:34px">0</bdi>'
   + '<button type="button" data-up aria-label="' + upAria + '">+</button></div></div>';
 }
 /** One value, three routes: buttons, arrow keys, Home and End on the handle, and a drag. */
 function slider(ctx, o) {
  var cur = o.start;
  function set(next, acted) {
   cur = clamp(next, o.min, o.max);
   o.handle.setAttribute('transform', o.tf(cur));
   o.handle.setAttribute('aria-valuenow', String(cur));
   o.handle.setAttribute('aria-valuetext', o.text(cur));
   var v = o.box.querySelector('[data-val]');
   if (v) v.textContent = num(cur);
   o.onChange(cur, acted);
  }
  o.box.querySelector('[data-dn]').addEventListener('click', function () { ctx.sfx('tick'); set(cur - 1, true); });
  o.box.querySelector('[data-up]').addEventListener('click', function () { ctx.sfx('tick'); set(cur + 1, true); });
  o.handle.addEventListener('keydown', function (ev) {
   var k = ev.key, nx = null;
   if (k === 'ArrowRight' || k === 'ArrowUp') nx = cur + 1;
   else if (k === 'ArrowLeft' || k === 'ArrowDown') nx = cur - 1;
   else if (k === 'Home') nx = o.min;
   else if (k === 'End') nx = o.max;
   if (nx === null) return;
   ev.preventDefault();
   ctx.sfx('tick');
   set(nx, true);
  });
  ctx.drag(o.handle, {
   move: function (px) {
    var n = clamp(Math.round(o.fromPx(px)), o.min, o.max);
    if (n !== cur) set(n, false);
   },
   end: function () { set(cur, true); }
  });
  return { set: set, get: function () { return cur; } };
 }
 /* number line from -6 to 6 with a card handle, shared by the substitution scenes */
 function NX(v) { return 36 + 27.5 * (v + 6); }
 function lineSvg() {
  var h = '<line x1="30" y1="215" x2="372" y2="215" stroke="' + PAL.line + '" stroke-width="3" stroke-linecap="round"/>', i;
  for (i = -6; i <= 6; i++) h += '<line x1="' + NX(i) + '" y1="210" x2="' + NX(i) + '" y2="220" stroke="' + PAL.ink + '" stroke-width="1.2"/>' + mt(NX(i), 240, num(i), 12, MUTED);
  return h + '<g id="nCard" tabindex="0" role="slider" aria-label="הקלט x; גרירה, כפתורים או מקשי חצים" aria-valuemin="-6" aria-valuemax="6" aria-valuenow="0" style="cursor:grab">'
   + '<rect x="-28" y="160" width="56" height="52" fill="transparent"/><rect x="-24" y="166" width="48" height="36" rx="8" fill="' + IN + '"/>'
   + '<text id="nCardV" x="0" y="192" direction="ltr" font-family="Secular One, sans-serif" font-size="20" fill="#fff" text-anchor="middle">0</text></g>';
 }
 function lineTf(v) { return 'translate(' + NX(v) + ' 0)'; }
 function setCard(ctx, v) { ctx.el('nCardV').textContent = num(v); }

 /* ---------- scene 1: read the notation ---------- */
 function labelScene(ctx) {
  var KEYS = ['name', 'inp', 'out'];
  var L = { name: 'שם הפונקציה', inp: 'קלט', out: 'פלט' };
  var PT = { name: 'p', inp: '4', out: '5' };
  var PX = { name: 62, inp: 150, out: 330 };
  var HX = { name: 70, inp: 201, out: 332 };
  var COL = { name: PAL.dark, inp: IN, out: OUT };
  var WHAT = { name: m('p') + ' הוא רק שם הכלל.', inp: 'הקלט הוא המספר שבתוך הסוגריים.', out: 'הפלט הוא המספר אחרי סימן השווה.' };
  var placed = { name: false, inp: false, out: false }, sel = null, h, k;
  h = '<rect x="2" y="2" width="398" height="196" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>'
   + mt(112, 70, '(', 34, PAL.ink) + mt(188, 70, ')', 34, PAL.ink) + mt(240, 70, '=', 34, PAL.ink);
  KEYS.forEach(function (key) {
   h += '<rect id="pb_' + key + '" x="' + (PX[key] - 24) + '" y="28" width="48" height="60" rx="10" fill="#fff" stroke="' + COL[key] + '" stroke-width="2.5" stroke-dasharray="6 4"/>'
    + mt(PX[key], 70, PT[key], 34, COL[key]) + ht(PX[key], 108, '', 13, COL[key]).replace('<text ', '<text id="pl_' + key + '" ');
  });
  KEYS.forEach(function (key) {
   h += '<g id="cd_' + key + '" style="cursor:grab"><g id="cdi_' + key + '"><rect x="' + (HX[key] - 54) + '" y="140" width="108" height="46" rx="12" fill="' + COL[key] + '"/>'
    + ht(HX[key], 169, L[key], 15, '#fff') + '</g></g>';
  });
  ctx.draw(h);
  var box = ctx.extra(FOCUS + '<div class="fc" dir="rtl" style="display:flex;flex-direction:column;gap:8px">'
   + '<b style="font-size:13px;text-align:center">שלב 1: בחר תווית. שלב 2: בחר חלק בסימון.</b>'
   + '<div data-labs style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">'
   + KEYS.map(function (key) { return '<button type="button" data-l="' + key + '" aria-pressed="false" style="' + btnStyle() + '">' + L[key] + '</button>'; }).join('')
   + '</div><div data-parts dir="ltr" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">'
   + KEYS.map(function (key) {
    return '<button type="button" data-p="' + key + '" aria-label="החלק ' + PT[key] + ' בסימון" style="' + btnStyle() + '">' + bdi(PT[key]) + '</button>';
   }).join('') + '</div></div>');
  ctx.register('judge', box);
  arrowNav(box.querySelector('[data-labs]'), 'button');
  arrowNav(box.querySelector('[data-parts]'), 'button');
  function update() {
   KEYS.forEach(function (key) {
    ctx.el('pb_' + key).setAttribute('fill', placed[key] ? PAL.soft : '#fff');
    ctx.el('pl_' + key).textContent = placed[key] ? L[key] : '';
    ctx.el('cdi_' + key).setAttribute('opacity', placed[key] ? '0.3' : '1');
    var lb = box.querySelector('[data-l="' + key + '"]'), pb = box.querySelector('[data-p="' + key + '"]');
    lb.disabled = placed[key]; pb.disabled = placed[key];
    paintSel(lb, sel === key);
   });
  }
  function assign(label, part) {
   sel = null;
   if (label === part) {
    placed[label] = true;
    ctx.sfx('tick');
    ctx.note(label === 'name' ? m('p') + ' הוא שם הפונקציה: הוא אומר איזה כלל פועל.'
     : label === 'inp' ? m('4') + ' בסוגריים הוא הקלט: זה מה שמכניסים לכלל.'
     : m('5') + ' הוא הפלט: זה מה שיוצא מהכלל.', 'good');
   } else {
    ctx.sfx('error');
    if (label === 'name' && part === 'inp') ctx.note('הסוגריים אומרים איזה קלט נכנס, לא כופלים באות ' + m('p') + '. ' + m('4') + ' הוא הקלט, ו־' + m('p') + ' הוא השם.');
    else ctx.note('התווית "' + L[label] + '" לא מתאימה ל־' + m(PT[part]) + '. ' + WHAT[part]);
   }
   update();
   if (KEYS.every(function (x) { return placed[x]; })) {
    ctx.caption(m('p(4) = 3\u00B74 \u2212 7 = 12 \u2212 7 = 5'));
    ctx.note('נכון! הקלט ' + m('4') + ' נכנס לכלל ' + m('3x \u2212 7') + ' והפלט הוא ' + m('5') + '. ' + m('p(4)') + ' הוא מספר: מה שיוצא כשמכניסים 4.', 'good');
    ctx.sfx('correct'); ctx.burst(14); ctx.solved();
   }
  }
  box.querySelectorAll('[data-l]').forEach(function (b) {
   b.addEventListener('click', function () {
    var key = b.getAttribute('data-l');
    sel = sel === key ? null : key; ctx.sfx('tick'); update();
    if (sel) ctx.note('בחרת "' + L[key] + '". עכשיו בחר חלק מתוך ' + m('p(4) = 5') + '.');
   });
  });
  box.querySelectorAll('[data-p]').forEach(function (b) {
   b.addEventListener('click', function () {
    if (!sel) { ctx.note('קודם בחר תווית, ואז חלק בסימון.'); return; }
    assign(sel, b.getAttribute('data-p'));
   });
  });
  KEYS.forEach(function (key) {
   var card = ctx.el('cd_' + key), lx = 0, ly = 0;
   ctx.drag(card, {
    start: function () { if (!placed[key]) { sel = key; update(); } },
    move: function (px, py) {
     if (placed[key]) return;
     lx = px; ly = py;
     card.setAttribute('transform', 'translate(' + (px - HX[key]) + ' ' + (py - 163) + ')');
    },
    end: function () {
     card.removeAttribute('transform');
     if (placed[key]) return;
     var hit = null;
     KEYS.forEach(function (p) { if (Math.abs(lx - PX[p]) <= 36 && ly < 118) hit = p; });
     if (hit) assign(key, hit); else update();
    }
   });
  });
  update();
  ctx.caption(m('p(x) = 3x \u2212 7'));
  ctx.note('צמד תווית לחלק: גרור כרטיס אל הסימון, או לחץ על כפתור תווית ואז על כפתור החלק. אפשר גם Tab, Enter וחיצים.');
 }

 /* ---------- scene 2: put a number into the slot ---------- */
 var RULES = {
  g: { n: 'g', show: '2x + 5', l2: function (v) { return 'g(' + num(v) + ') = 2\u00B7' + par(v) + ' + 5'; }, l3: function (v) { return '= ' + num(2 * v) + ' + 5'; }, ev: function (v) { return 2 * v + 5; } },
  q: { n: 'q', show: 'x\u00B2 \u2212 3', l2: function (v) { return 'q(' + num(v) + ') = ' + par(v) + '\u00B2 \u2212 3'; }, l3: function (v) { return '= ' + (v * v) + ' \u2212 3'; }, ev: function (v) { return v * v - 3; } }
 };
 function slotScene(ctx) {
  var rule = 'g', seen = {}, x = 0;
  ctx.draw('<rect x="2" y="2" width="398" height="252" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>'
   + '<text id="sRule" x="201" y="34" direction="ltr" font-family="Secular One, sans-serif" font-size="20" fill="' + PAL.dark + '" text-anchor="middle"></text>'
   + ht(398, 72, 'קלט', 13, IN, 'end') + ht(398, 148, 'פלט', 13, OUT, 'end')
   + '<rect x="40" y="48" width="322" height="34" rx="10" fill="' + PAL.soft + '" stroke="' + IN + '" stroke-width="2" stroke-dasharray="6 4"/>'
   + '<text id="sL2" x="201" y="72" direction="ltr" font-family="Secular One, sans-serif" font-size="20" fill="' + PAL.ink + '" text-anchor="middle"></text>'
   + '<text id="sL3" x="201" y="112" direction="ltr" font-family="Secular One, sans-serif" font-size="20" fill="' + PAL.ink + '" text-anchor="middle"></text>'
   + '<text id="sL4" x="201" y="148" direction="ltr" font-family="Secular One, sans-serif" font-size="24" fill="' + OUT + '" text-anchor="middle"></text>'
   + lineSvg());
  var box = ctx.extra(FOCUS + '<div class="fc" dir="rtl">' + stepHtml('x', 'הקטן את הקלט ב־1', 'הגדל את הקלט ב־1') + '</div>');
  ctx.register('stepper', box);
  function hi(t, v) { return t.split('@').map(function (s, i) { return i % 2 ? '<tspan fill="' + IN + '" font-weight="bold">' + s + '</tspan>' : s; }).join(''); }
  function redraw() {
   var R = RULES[rule], l2 = R.l2(x);
   ctx.el('sRule').innerHTML = R.n + '(x) = ' + R.show;
   var inner = rule === 'g' ? ['g(', num(x), ') = 2\u00B7', par(x), ' + 5'] : ['q(', num(x), ') = ', par(x), '\u00B2 \u2212 3'];
   ctx.el('sL2').innerHTML = hi(inner[0] + '@' + inner[1] + '@' + inner[2] + '@' + inner[3] + '@' + inner[4], x);
   ctx.el('sL3').textContent = R.l3(x);
   ctx.el('sL4').textContent = '= ' + num(R.ev(x));
   setCard(ctx, x);
  }
  function done() {
   if (seen.g3 && seen.gm4 && seen.qm2) {
    ctx.note('נכון! שלושה קלטים הוצבו, ושניים שליליים נכנסו בסוגריים: ' + m('g(\u22124) = \u22123') + ' ו־' + m('q(\u22122) = 1') + '.', 'good');
    ctx.sfx('correct'); ctx.burst(14); ctx.solved();
   }
  }
  function onChange(v, acted) {
   x = v; redraw();
   var R = RULES[rule], out = R.ev(v);
   ctx.caption(m(R.l2(v) + ' ' + R.l3(v) + ' = ' + num(out)));
   if (!acted) return;
   if (rule === 'g' && v === 3) seen.g3 = true;
   if (rule === 'g' && v === -4) seen.gm4 = true;
   if (rule === 'q' && v === -2) seen.qm2 = true;
   if (v < 0) {
    ctx.note('הקלט ' + m(num(v)) + ' שלילי, ולכן הוא נכנס בסוגריים: ' + m(par(v)) + '.' + (rule === 'q'
     ? ' בלי סוגריים היה כתוב ' + m('\u2212' + Math.abs(v) + '\u00B2 = ' + num(-v * v)) + ', וזו טעות.' : ''));
   } else ctx.note('הקלט ' + m(String(v)) + ' נכנס לחריץ במקום ' + m('x') + ': ' + m(R.l2(v)) + '.');
   if (!seen.g3 && rule === 'g' && v !== 3) ctx.note('הצב ' + m('3') + ', ואחר כך ' + m('\u22124') + ', ואז עבור לכלל ' + m('q') + ' והצב ' + m('\u22122') + '.');
   done();
  }
  var sl = slider(ctx, {
   handle: ctx.el('nCard'), box: box, min: -6, max: 6, start: 0, tf: lineTf,
   fromPx: function (p) { return (p - 36) / 27.5 - 6; }, text: function (v) { return 'x = ' + num(v); }, onChange: onChange
  });
  ctx.button(m('g(x) = 2x + 5'), function () { rule = 'g'; sl.set(sl.get(), false); ctx.note('הכלל ' + m('g') + ': הצב ' + m('3') + ' ואחר כך ' + m('\u22124') + '.'); ['bg', 'bq'].forEach(function (id) { paintSel(ctx.el(id), id === 'bg'); }); }, { id: 'bg', target: 'stepper' });
  ctx.button(m('q(x) = x\u00B2 \u2212 3'), function () { rule = 'q'; sl.set(sl.get(), false); ctx.note('הכלל ' + m('q') + ': הצב ' + m('\u22122') + ' וראה את הסוגריים.'); ['bg', 'bq'].forEach(function (id) { paintSel(ctx.el(id), id === 'bq'); }); }, { id: 'bq' });
  paintSel(ctx.el('bg'), true); paintSel(ctx.el('bq'), false);
  sl.set(0, false);
  ctx.note('הזז את כרטיס הקלט בגרירה, בכפתורי ' + m('\u2212') + ' ו־' + m('+') + ' או במקשי החצים (Home ו־End לקצוות). הצב ' + m('3') + ' ואחר כך ' + m('\u22124') + '.');
 }

 /* ---------- scene 3: from the output to the input ---------- */
 function backScene(ctx) {
  var x = 0, found = false, stage = 0, lines = ['2x + 5 = 1'];
  ctx.draw('<rect x="2" y="2" width="398" height="252" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>'
   + mt(201, 34, 'g(x) = 2x + 5', 20, PAL.dark)
   + ht(398, 66, 'פלט נעול', 13, OUT, 'end') + ht(398, 118, 'קלט', 13, IN, 'end') + ht(398, 150, 'פלט', 13, OUT, 'end')
   + '<rect x="110" y="44" width="182" height="34" rx="10" fill="' + PAL.warmSoft + '" stroke="' + OUT + '" stroke-width="2.5"/>'
   + mt(201, 68, 'g(x) = 1', 20, OUT)
   + '<text id="bL" x="201" y="118" direction="ltr" font-family="Secular One, sans-serif" font-size="20" fill="' + PAL.ink + '" text-anchor="middle"></text>'
   + '<rect id="bTray" x="130" y="126" width="142" height="34" rx="10" fill="#fff" stroke="' + OUT + '" stroke-width="2.5"/>'
   + '<text id="bO" x="201" y="151" direction="ltr" font-family="Secular One, sans-serif" font-size="20" fill="' + OUT + '" text-anchor="middle"></text>'
   + lineSvg());
  var OPS = [['sub', 'חסר 5 משני הצדדים'], ['add', 'הוסף 5 משני הצדדים'], ['div', 'חלק ב־2 את שני הצדדים'], ['mul', 'הכפל ב־2 את שני הצדדים']];
  var box = ctx.extra(FOCUS + '<div class="fc" dir="rtl" style="display:flex;flex-direction:column;gap:8px">'
   + stepHtml('x', 'הקטן את הקלט ב־1', 'הגדל את הקלט ב־1')
   + '<b style="font-size:13px;text-align:center">כשהמגש מציג 1, כתוב את שלבי הביטול:</b>'
   + '<div data-ops style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">'
   + OPS.map(function (o) { return '<button type="button" data-op="' + o[0] + '" style="' + btnStyle() + '" disabled>' + o[1].replace('5', m('5')).replace('2', m('2')) + '</button>'; }).join('') + '</div></div>');
  ctx.register('stepper', box);
  arrowNav(box.querySelector('[data-ops]'), 'button');
  function redraw() {
   var out = 2 * x + 5;
   ctx.el('bL').textContent = 'g(' + num(x) + ') = 2\u00B7' + par(x) + ' + 5';
   ctx.el('bO').textContent = '= ' + num(out);
   ctx.el('bTray').setAttribute('stroke', out === 1 ? PAL.good : OUT);
   ctx.el('bTray').setAttribute('fill', out === 1 ? PAL.goodSoft : '#fff');
   setCard(ctx, x);
  }
  function eqs() { ctx.caption(m(lines.join(',  '))); }
  function onChange(v, acted) {
   x = v; redraw();
   var out = 2 * v + 5;
   if (!acted) return;
   if (out === 1) {
    found = true;
    box.querySelectorAll('[data-op]').forEach(function (b) { b.disabled = false; });
    ctx.sfx('tick'); eqs();
    ctx.note('נכון! הקלט ' + m('\u22122') + ' נותן פלט ' + m('1') + '. עכשיו כתוב איך מגיעים אליו בביטול: בחר שלב בכפתורים.', 'good');
   } else if (v === 3) ctx.note(m('g(3) = 11') + ' מחשבים בהצבה. כאן הפלט נעול על ' + m('1') + ' ומחפשים קלט, לכן ' + m('3') + ' אינו מתאים.');
   else ctx.note(out > 1 ? 'הפלט ' + m(num(out)) + ' גדול מ־' + m('1') + '. הקטן את הקלט.' : 'הפלט ' + m(num(out)) + ' קטן מ־' + m('1') + '. הגדל את הקלט.');
  }
  var sl = slider(ctx, {
   handle: ctx.el('nCard'), box: box, min: -6, max: 6, start: 0, tf: lineTf,
   fromPx: function (p) { return (p - 36) / 27.5 - 6; }, text: function (v) { return 'x = ' + num(v); }, onChange: onChange
  });
  box.querySelectorAll('[data-op]').forEach(function (b) {
   b.addEventListener('click', function () {
    var op = b.getAttribute('data-op');
    if (!found) return;
    if (stage === 0 && op === 'sub') { stage = 1; lines.push('2x = \u22124'); ctx.sfx('tick'); eqs(); ctx.note('חיבור מבטלים בחיסור: ' + m('1 \u2212 5 = \u22124') + '. נשאר ' + m('2x = \u22124') + '.', 'good'); }
    else if (stage === 1 && op === 'div') {
     stage = 2; lines.push('x = \u22122'); ctx.sfx('correct'); eqs(); ctx.burst(14); ctx.solved();
     ctx.note('נכון! ' + m('\u22124 \u00F7 2 = \u22122') + '. בדיקה: ' + m('g(\u22122) = 2\u00B7(\u22122) + 5 = 1') + '. שני כיוונים שונים: ' + m('g(3) = 11') + ' מציבים, ' + m('g(x) = 1') + ' פותרים משוואה.', 'good');
    } else if (stage === 2) ctx.note('כבר מצאת ' + m('x = \u22122') + '. אפשר להמשיך.');
    else if (op === 'add') ctx.note('הוספה לא מבטלת חיבור: ' + m('1 + 5 = 6') + ' נותן ' + m('2x = 6') + ' ו־' + m('x = 3') + ', אבל ' + m('g(3) = 11') + '. מבטלים חיבור בחיסור.');
    else if (op === 'mul') ctx.note('כפל ב־' + m('2') + ' לא מבטל כפל ב־' + m('2') + '. מבטלים כפל בחילוק, אבל קודם מבטלים את ה־' + m('+ 5') + '.');
    else if (stage === 0) ctx.note('קודם מבטלים את החיבור: ' + m('2x + 5 = 1') + ' עדיין כולל ' + m('+ 5') + '. התחל בחיסור ' + m('5') + '.');
    else if (op === 'sub') ctx.note('את ה־' + m('5') + ' כבר ביטלת. עכשיו נשאר ' + m('2x = \u22124') + ': בטל את הכפל.');
    else ctx.note('כפל ב־' + m('2') + ' נותן ' + m('\u22128') + ', ולא את הקלט. ' + m('2x') + ' הוא כפל, ומבטלים אותו בחילוק ב־' + m('2') + '.');
   });
  });
  sl.set(0, false);
  eqs();
  ctx.note('דוגמה פתורה: ' + m('p(x) = 8') + ', ' + m('3x \u2212 7 = 8') + ', ' + m('3x = 15') + ', ' + m('x = 5') + '. בדיקה ' + m('p(5) = 8') + '. עכשיו הזז את הקלט בגרירה, בכפתורים או בחיצים עד שהמגש מראה ' + m('1') + '.');
 }

 /* ---------- scene 4: graph and table ---------- */
 var TX = [-2, 0, 1, 3];
 function GPX(v) { return 60 + (v + 3) * 40; }
 function GPY(y) { return 130 - 20 * y; }
 function graphScene(ctx) {
  var x = 0, filled = {}, solved = false, h, i;
  h = '<rect x="2" y="2" width="398" height="256" rx="16" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>';
  for (i = -3; i <= 4; i++) if (i) h += '<line x1="' + GPX(i) + '" y1="125" x2="' + GPX(i) + '" y2="135" stroke="' + PAL.ink + '"/>' + mt(GPX(i), 148, num(i), 11, MUTED);
  for (i = -6; i <= 6; i += 2) if (i) h += '<line x1="' + (GPX(0) - 5) + '" y1="' + GPY(i) + '" x2="' + (GPX(0) + 5) + '" y2="' + GPY(i) + '" stroke="' + PAL.ink + '"/>' + mt(GPX(0) - 9, GPY(i) + 4, num(i), 11, MUTED, 'end');
  h += '<path d="M24 130 H384 M' + GPX(0) + ' 252 V10" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
   + '<line x1="' + GPX(-2.5) + '" y1="' + GPY(-6) + '" x2="' + GPX(3.5) + '" y2="' + GPY(6) + '" stroke="' + PAL.main + '" stroke-width="3"/>'
   + ht(378, 122, 'x \u2014 קלט', 12, IN, 'end') + ht(GPX(0) + 8, 20, 'y \u2014 פלט', 12, OUT, 'start')
   + '<g id="gDots"></g><line id="gV" stroke="' + IN + '" stroke-width="2.5" stroke-dasharray="5 4"/><line id="gH" stroke="' + OUT + '" stroke-width="2.5" stroke-dasharray="5 4"/>'
   + '<g id="gM" tabindex="0" role="slider" aria-label="הסמן על הישר; גרירה, כפתורים או מקשי חצים" aria-valuemin="-2" aria-valuemax="3" aria-valuenow="0" style="cursor:grab">'
   + '<rect x="-26" y="-26" width="52" height="52" fill="transparent"/><circle r="11" fill="#fff" stroke="' + IN + '" stroke-width="4"/></g>';
  ctx.draw(h);
  var box = ctx.extra(FOCUS + '<div class="fc" dir="rtl" style="display:flex;flex-direction:column;gap:8px">'
   + stepHtml('x', 'הזז את הסמן שמאלה ב־1', 'הזז את הסמן ימינה ב־1')
   + '<div data-chips dir="ltr" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">'
   + TX.map(function (v) { return '<button type="button" data-t="' + v + '" style="' + btnStyle() + '" aria-label="עבור לקלט ' + num(v) + '"></button>'; }).join('') + '</div>'
   + '<div data-judge hidden><b style="display:block;font-size:13px;text-align:center;margin-bottom:6px">דנה אמרה: ' + bdi('f(5) = 3') + '. האם זה נכון?</b>'
   + '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px"><button type="button" data-j="yes" style="' + btnStyle() + '">נכון</button>'
   + '<button type="button" data-j="no" style="' + btnStyle() + '">לא נכון</button></div></div></div>');
  ctx.register('stepper', box);
  arrowNav(box.querySelector('[data-chips]'), 'button');
  function fy(v) { return 2 * v - 1; }
  function redraw() {
   var y = fy(x);
   ctx.el('gM').setAttribute('transform', 'translate(' + GPX(x) + ' ' + GPY(y) + ')');
   var vl = ctx.el('gV'), hl = ctx.el('gH');
   vl.setAttribute('x1', GPX(x)); vl.setAttribute('y1', GPY(y)); vl.setAttribute('x2', GPX(x)); vl.setAttribute('y2', 130);
   hl.setAttribute('x1', GPX(x)); hl.setAttribute('y1', GPY(y)); hl.setAttribute('x2', GPX(0)); hl.setAttribute('y2', GPY(y));
   var dots = '';
   TX.forEach(function (v) {
    if (filled[v]) dots += '<circle cx="' + GPX(v) + '" cy="' + GPY(fy(v)) + '" r="6" fill="' + PAL.good + '"/>';
   });
   ctx.el('gDots').innerHTML = dots;
   box.querySelectorAll('[data-t]').forEach(function (b) {
    var v = Number(b.getAttribute('data-t'));
    b.innerHTML = bdi('f(' + num(v) + ') = ' + (filled[v] ? num(fy(v)) : '?'));
    b.style.background = filled[v] ? PAL.goodSoft : (v === x ? PAL.warmSoft : PAL.soft);
   });
  }
  function count() { return TX.filter(function (v) { return filled[v]; }).length; }
  function onChange(v, acted) {
   x = v; redraw();
   var y = fy(v);
   ctx.caption(m('f(' + num(v) + ') = 2\u00B7' + par(v) + ' \u2212 1 = ' + num(y)));
   if (acted) ctx.note('הסמן בנקודה ' + m('(' + num(v) + ', ' + num(y) + ')') + ': הקלט ' + m(num(v)) + ' קודם, והפלט ' + m(num(y)) + ' אחריו.');
  }
  var sl = slider(ctx, {
   handle: ctx.el('gM'), box: box, min: -2, max: 3, start: 0, tf: function (v) { return 'translate(' + GPX(v) + ' ' + GPY(fy(v)) + ')'; },
   fromPx: function (p) { return (p - 60) / 40 - 3; }, text: function (v) { return 'x = ' + num(v) + ', y = ' + num(fy(v)); }, onChange: onChange
  });
  box.querySelectorAll('[data-t]').forEach(function (b) {
   b.addEventListener('click', function () { ctx.sfx('tick'); sl.set(Number(b.getAttribute('data-t')), true); });
  });
  ctx.button('הוסף את הנקודה לטבלה', function () {
   if (TX.indexOf(x) < 0) { ctx.note('בטבלה צריך את הקלטים ' + m('\u22122, 0, 1, 3') + '. הזז את הסמן אל אחד מהם.'); return; }
   filled[x] = true; ctx.sfx('tick'); redraw();
   if (count() === 4) {
    box.querySelector('[data-judge]').hidden = false;
    ctx.note('הטבלה שלמה ושלוש נקודות ומעלה על הישר. עכשיו בדוק את הטענה של דנה.', 'good');
   } else ctx.note('נוספה השורה ' + m('f(' + num(x) + ') = ' + num(fy(x))) + '. נשארו ' + (4 - count()) + '.');
  }, { id: 'gAdd', target: 'stepper' });
  box.querySelectorAll('[data-j]').forEach(function (b) {
   b.addEventListener('click', function () {
    var yes = b.getAttribute('data-j') === 'yes';
    if (yes) {
     ctx.sfx('error');
     ctx.note('בדוק: ' + m('f(5) = 2\u00B75 \u2212 1 = 9') + ', ולא ' + m('3') + '. הנקודה ' + m('(5, 3)') + ' אינה על הישר. אולי הוחלפו הקלט והפלט: ' + m('(3, 5)') + ' כן על הישר.');
    } else if (!solved) {
     solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved();
     ctx.note('נכון! ' + m('f(5) = 9') + '. הזוג ' + m('(3, 5)') + ' אומר ' + m('f(3) = 5') + ': הקואורדינטה הראשונה היא הקלט והשנייה הפלט.', 'good');
    }
   });
  });
  sl.set(0, false);
  ctx.note('הזז את הסמן על הישר בגרירה, בכפתורים או במקשי החצים, ובכל מקום מלא שורה בטבלה בכפתור ההוספה.');
 }

 /* ---------- quizzes ---------- */
 var steps = [
  {
   mode: 'intro', tA: 'סימון פונקציה', sub: 'הסוגריים הם קלט, לא כפל. ' + m('f(3)') + ' הוא מספר.',
   tip: m('f(3)') + ' הוא מספר: מה שיוצא כשמכניסים ' + m('3') + '. מה הכלל עושה למספר?',
   emoji: '\uD83D\uDD22', eq: m('p(x) = 3x \u2212 7'),
   note: 'הכלל ' + m('p') + ' לוקח מספר, מכפיל ב־' + m('3') + ' ומחסר ' + m('7') + '. המספר בסוגריים הוא הקלט.',
   cue: 'מוכן לקרוא את הסימון?', btn: 'בוא נתחיל ←'
  },
  {
   mode: 'scene', tA: 'קוראים את הסימון', sub: 'צמד שלוש תוויות לחלקי ' + m('p(4) = 5') + ': בגרירה, בכפתורי המסך או במקלדת.',
   tip: 'שם הכלל, הקלט והפלט: שלושה חלקים שונים.',
   aspect: [402, 200], alt: 'הסימון p של 4 שווה 5 עם שלוש תוויות לגרירה: שם הפונקציה, קלט ופלט',
   cue: 'צמד את שלוש התוויות', cueDone: 'אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'judge', text: 'בחר תווית בכפתור, ואז בחר חלק בסימון.' }, setup: labelScene
  },
  {
   mode: 'quiz', tA: 'מחשבים ערך', sub: 'נתונה ' + m('p(x) = 3x \u2212 7') + '. כמה שווה ' + m('p(4)') + '?',
   tip: 'הצב ' + m('4') + ' במקום ' + m('x') + ' וחשב לפי הסדר.', btn: 'המשך ←',
   win: 'בדיוק. ' + m('p(4) = 5') + '.', wrongSay: 'הצב ' + m('4') + ' ואז חשב כפל וחיסור.',
   opts: [
    { t: '5', c: true, f: m('3\u00B74 \u2212 7 = 12 \u2212 7 = 5') + '. הקלט ' + m('4') + ' והפלט ' + m('5') + '.' },
    { t: '12', f: 'חישבת רק ' + m('3\u00B74 = 12') + ' ושכחת לחסר ' + m('7') + '.' },
    { t: '19', f: 'חישבת ' + m('3\u00B74 + 7') + ': הסימן של ' + m('7') + ' התהפך. הכלל מחסר.' },
    { t: '7', f: 'חישבת ' + m('3 + 4') + ': קראת את הסוגריים כחיבור. הם אומרים איזה קלט נכנס.' }
   ],
   hints: ['הסוגריים אומרים איזה קלט נכנס. הכנס ' + m('4') + ' במקום ' + m('x') + '.', 'חשב ' + m('3\u00B74') + ' ואחר כך חסר ' + m('7') + '.']
  },
  {
   mode: 'scene', tA: 'מציבים בחריץ', sub: 'הכנס מספר לחריץ בגרירה, בכפתורים או במקשי החצים. קלט שלילי נכנס בסוגריים.',
   tip: 'המספר שנכנס מקבל סוגריים כשהוא שלילי.',
   aspect: [402, 256], alt: 'חריץ שבו מציבים קלט בכלל, וציר מספרים עם כרטיס קלט לגרירה',
   cue: 'הצב ' + 'שלושה קלטים', cueDone: 'אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'stepper', text: 'אפשר להזיז את הקלט בכפתורי ' + m('\u2212') + ' ו־' + m('+') + ' או במקשי החצים.' }, setup: slotScene
  },
  {
   mode: 'quiz', tA: 'קלט שלילי', sub: 'נתונה ' + m('q(x) = x\u00B2 \u2212 3') + '. כמה שווה ' + m('q(\u22122)') + '?',
   tip: 'המינוס נכנס יחד עם המספר, בתוך סוגריים.', btn: 'המשך ←',
   win: 'בדיוק. ' + m('q(\u22122) = 1') + '.', wrongSay: 'שים את הקלט בסוגריים לפני שמעלים בריבוע.',
   opts: [
    { t: '1', c: true, f: m('(\u22122)\u00B2 \u2212 3 = 4 \u2212 3 = 1') + '. הסוגריים הכניסו את המינוס לריבוע.' },
    { t: '\u22127', f: 'חישבת ' + m('\u22122\u00B2 \u2212 3 = \u22124 \u2212 3') + ' בלי סוגריים. הריבוע חל על ' + m('\u22122') + ' כולו.' },
    { t: '\u22125', f: 'לא העלית בריבוע: ' + m('\u22122 \u2212 3 = \u22125') + '. הכלל מעלה את הקלט בריבוע.' },
    { t: '7', f: 'חישבת ' + m('4 + 3') + ' ולא חיסור. הכלל הוא ' + m('x\u00B2 \u2212 3') + '.' }
   ],
   hints: ['כתוב ' + m('q(\u22122) = (\u22122)\u00B2 \u2212 3') + ' עם סוגריים.', m('(\u22122)\u00B2') + ' הוא ' + m('4') + '. ואז חסר ' + m('3') + '.']
  },
  {
   mode: 'scene', tA: 'מהפלט אל הקלט', sub: 'הפלט נעול. מצא את הקלט בגרירה, בכפתורים או במקלדת, וכתוב את שלבי הביטול.',
   tip: m('g(x) = 1') + ' היא משוואה: מחפשים איזה קלט נותן ' + m('1') + '.',
   aspect: [402, 256], alt: 'פלט נעול על 1, מגש פלט וציר מספרים עם כרטיס קלט לגרירה',
   cue: 'מצא את הקלט וכתוב את שלבי הביטול', cueDone: 'אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'stepper', text: 'הזז את הקלט עד שהמגש מראה ' + m('1') + ': בכפתורים או בחיצים.' }, setup: backScene
  },
  {
   mode: 'quiz', tA: 'מוצאים קלט', sub: 'נתונה ' + m('g(x) = 2x + 5') + '. מצא ' + m('x') + ' שבו ' + m('g(x) = 1') + '.',
   tip: 'זו משוואה: בטל קודם חיבור ואז כפל.', btn: 'המשך ←',
   win: 'בדיוק. ' + m('x = \u22122') + '.', wrongSay: 'בדוק את התשובה: הצב אותה ב־' + m('g') + '.',
   opts: [
    { t: 'x = \u22122', c: true, f: m('2x + 5 = 1') + ', ' + m('2x = \u22124') + ', ' + m('x = \u22122') + '. בדיקה: ' + m('2\u00B7(\u22122) + 5 = 1') + '.' },
    { t: 'x = 11', f: 'זה פלט ולא קלט, ו־' + m('g(3) = 11') + ' הוא חישוב בהצבה. כאן ' + m('g(x) = 1') + ' ומחפשים ' + m('x') + '.' },
    { t: 'x = 2', f: 'איבדת את המינוס: ' + m('\u22124 \u00F7 2 = \u22122') + ', לא ' + m('2') + '. בדיקה: ' + m('g(2) = 9') + '.' },
    { t: 'x = 3', f: 'חישבת ' + m('2x = 1 + 5 = 6') + ': חיברת במקום לבטל. מבטלים ' + m('+ 5') + ' בחיסור. ' + m('g(3) = 11') + '.' }
   ],
   hints: ['בטל את ' + m('+ 5') + ' בחיסור ' + m('5') + ' משני הצדדים.', m('2x = 1 \u2212 5') + '. עכשיו חלק ב־' + m('2') + '.']
  },
  {
   mode: 'scene', tA: 'גרף וטבלה', sub: 'הזז סמן על הישר של ' + m('f(x) = 2x \u2212 1') + ' ומלא טבלה, בגרירה, בכפתורים או במקשי החצים.',
   tip: 'בנקודה ' + m('(a, b)') + ' הקלט הוא ' + m('a') + ' והפלט הוא ' + m('b') + '.',
   aspect: [402, 260], alt: 'צירים, ישר של f של x שווה 2x פחות 1 וסמן להזזה על הישר',
   cue: 'מלא את הטבלה ובדוק את הטענה', cueDone: 'אפשר להמשיך ←', btn: 'המשך ←',
   nudge: { target: 'stepper', text: 'הזז את הסמן בכפתורים או במקשי החצים.' }, setup: graphScene
  },
  {
   mode: 'quiz', tA: 'קוראים מגרף', sub: 'בגרף של ' + m('f') + ' יש את הנקודה ' + m('(3, 5)') + '. איזה משפט נכון?', tip: 'הקואורדינטה הראשונה היא הקלט.', btn: 'לסיכום ←',
   win: 'בדיוק. ' + m('f(3) = 5') + '.', wrongSay: 'מי הקלט ומי הפלט בנקודה?',
   opts: [
    { t: 'f(3) = 5', c: true, f: 'הקואורדינטה הראשונה היא הקלט: ' + m('f(3) = 5') + '.' },
    { t: 'f(5) = 3', f: 'הוחלף סדר הקלט והפלט. קלט קודם: ' + m('(5, 3)') + ' אומר ' + m('f(5) = 3') + ', וזו נקודה אחרת.' },
    { t: 'f(3) = 8', f: 'חיברת את שתי הקואורדינטות. הפלט הוא ' + m('5') + ', לא סכום.' },
    { t: m('f') + ' כפול ' + m('3') + ' שווה ' + m('5'), f: 'הסוגריים אומרים איזה קלט נכנס, לא כופלים באות ' + m('f') + '.' }
   ],
   hints: ['בזוג הסדור המספר הראשון הוא הקלט והשני הוא הפלט.', 'הקלט ' + m('3') + ' נכנס לסוגריים של ' + m('f') + ', והפלט ' + m('5') + ' אחרי השווה.']
  },
  {
   mode: 'finish', tA: 'סיימת את סימון הפונקציה', sub: 'הסוגריים הם קלט, לא כפל.',
   tip: 'כל הכבוד. אתה יודע להציב, לפתור ולקרוא מגרף.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
   finalLead: 'שלוש שורות לזכור:',
   formula: m('f(a)') + ': מציבים. ' + m('f(x) = k') + ': פותרים משוואה. בגרף: קודם קלט ואחריו פלט.'
  }
 ];

 window.NoamGame.boot({
  slug: 'function-notation-grade8', mascot: 'אליהו', steps: steps,
  skills: [
   { step: 2, name: 'קריאת הסימון', math: 'p(4) = 5' },
   { step: 4, name: 'הצבה כולל קלט שלילי', math: 'q(\u22122) = 1' },
   { step: 6, name: 'מציאת קלט מפלט', math: 'g(x) = 1' },
   { step: 8, name: 'קריאה מגרף', math: 'f(3) = 5' }
  ],
  bonus: {
   label: 'בדוק את התלמיד', closeLabel: 'סגור את הבונוס', hint: 'מצא את השלב השגוי בחישוב של דנה.',
   setup: function (box, ctx) {
    var n = 0, lines = [], wrongAt = 0, found = false, title = '';
    box.innerHTML = '<div class="bTitle">בדוק את התלמיד</div><div class="bSub" data-q></div>'
     + '<div data-rows style="display:flex;flex-direction:column;gap:6px"></div>'
     + '<div class="bOk" data-ok hidden aria-live="polite"></div>'
     + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">כלל חדש ↻</button>';
    function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
    function build(find, a, b, c, bad) {
     var P = a * c, T, W, v, k;
     if (!find) {
      v = P + b;
      T = ['f(' + num(c) + ') = ' + a + '\u00B7' + par(c) + term(b), '= ' + num(P) + term(b), '= ' + num(v), 'f(' + num(c) + ') = ' + num(v)];
      if (bad === 2) { W = [T[0], '= ' + num(P) + term(-b), '= ' + num(P - b), 'f(' + num(c) + ') = ' + num(P - b)]; }
      else { W = [T[0], T[1], '= ' + num(v + 2), 'f(' + num(c) + ') = ' + num(v + 2)]; }
     } else {
      k = a * c + b;
      T = [a + 'x' + term(b) + ' = ' + num(k), a + 'x = ' + num(k) + term(-b), a + 'x = ' + num(k - b), 'x = ' + num(c)];
      var d = bad === 2 ? k + b : k - b + 2;
      var xs = function (t) { return t % a === 0 ? num(t / a) : num(t) + ' \u00F7 ' + a; };
      W = [T[0], bad === 2 ? a + 'x = ' + num(k) + term(b) : T[1], a + 'x = ' + num(d), 'x = ' + xs(d)];
     }
     return { T: T, W: W };
    }
    function roll() {
     var seq = n, find = seq % 2 === 1, a = rnd(2, 5), b = rnd(-7, 7) || 3, c = rnd(-5, 5) || 2, bad = rnd(2, 3);
     if (seq === 0) { a = 2; b = 5; c = -4; bad = 2; }
     if (seq === 1) { a = 2; b = 5; c = -2; bad = 2; }
     if (seq === 2) { c = rnd(1, 5); }
     if (seq === 3) { c = rnd(1, 5); }
     n++;
     var r = build(find, a, b, c, bad);
     lines = r.W; wrongAt = bad - 1; found = false;
     var rule = a + 'x' + term(b);
     var who = ['דנה', 'יובל', 'נועה', 'איתי'][seq % 4];
     box.querySelector('[data-q]').innerHTML = who + ' פתרה את ' + (find ? bdi('f(x) = ' + num(a * c + b)) : bdi('f(' + num(c) + ')')) + ' כאשר ' + bdi('f(x) = ' + rule) + '. לחץ על השלב שבו נמצאת השגיאה הראשונה.';
     var rows = box.querySelector('[data-rows]');
     rows.innerHTML = lines.map(function (t, i) {
      return '<button type="button" data-i="' + i + '" style="' + btnStyle() + ';text-align:center" aria-label="שלב ' + (i + 1) + '">' + bdi(t) + '</button>';
     }).join('');
     rows.querySelectorAll('button').forEach(function (b2) {
      b2.addEventListener('click', function () {
       var i = Number(b2.getAttribute('data-i')), ok = box.querySelector('[data-ok]');
       ok.hidden = false;
       if (i === wrongAt) {
        ok.style.color = PAL.good; ctx.sfx('correct');
        ok.innerHTML = 'נכון! השלב הנכון: ' + bdi(r.T[i]) + '.' + (find ? ' מבטלים חיבור בחיסור.' : ' מחשבים ' + bdi('a\u00B7x') + ' ואחר כך מוסיפים ' + bdi('b') + ' עם הסימן שלו.');
       } else {
        ok.style.color = BAD; ctx.sfx('error');
        ok.innerHTML = i < wrongAt ? 'עד שלב ' + (i + 1) + ' הכול נכון. חפש שלב מאוחר יותר.' : 'השגיאה התחילה קודם: בדוק את השלב הראשון שאינו נובע מהקודם.';
       }
      });
     });
     box.querySelector('[data-ok]').hidden = true;
    }
    box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
    roll();
   }
  }
 });
}());
