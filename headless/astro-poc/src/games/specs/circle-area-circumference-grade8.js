/** מעגל, עיגול והמיתר החבוי: זיהוי מעגל מול עיגול, רדיוס מול קוטר, היקף, שטח ומיתר. */
(function () {
'use strict';
var m = window.NoamGame.m;
var PAL = window.NoamGame.palette;
var BAD = '#b91c1c';
var FOCUS = '<style>#card:focus-visible rect{stroke:#f59e0b;stroke-width:5}[role=slider]:focus-visible circle:last-child{stroke:#f59e0b;stroke-width:6}</style>';
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function bdi(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
function mathText(id, x, y, text, size) {
return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" fill="' + PAL.ink + '">' + text + '</text>';
}
function heText(id, x, y, text, size, color) {
return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="700" font-size="' + (size || 14) + '" fill="' + (color || PAL.ink) + '">' + text + '</text>';
}
function attrs(el, values) { Object.keys(values).forEach(function (key) { el.setAttribute(key, values[key]); }); }
function num(v) { return v < 0 ? '\u2212' + (-v) : String(v); }
function stepper(prefix, label, sym) {
return '<div class="unit" dir="ltr"><button type="button" id="' + prefix + 'Minus" aria-label="הקטן את ' + label + '" style="min-width:44px;min-height:44px">\u2212</button>'
+ '<span dir="rtl" style="font:700 13px Heebo,sans-serif">' + label + '</span>'
+ '<bdi class="var math" dir="ltr" id="' + prefix + 'Value">' + sym + '</bdi>'
+ '<button type="button" id="' + prefix + 'Plus" aria-label="הגדל את ' + label + '" style="min-width:44px;min-height:44px">+</button></div>';
}
function handleNode(id, label, lo, hi, value, fill) {
return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + value + '" style="cursor:grab">'
+ '<circle r="26" fill="transparent"/><circle r="11" fill="' + (fill || '#fff') + '" stroke="' + PAL.main + '" stroke-width="4"/></g>';
}
function wireKeys(el, get, set, lo, hi, delta) {
el.addEventListener('keydown', function (event) {
var change = { ArrowRight: delta, ArrowUp: delta, ArrowLeft: -delta, ArrowDown: -delta }[event.key];
if (event.key === 'Home') { event.preventDefault(); set(lo); return; }
if (event.key === 'End') { event.preventDefault(); set(hi); return; }
if (!change) return;
event.preventDefault(); set(get() + change);
});
}

/* סצנה 1: מעגל או עיגול */
function sortScene(ctx) {
var cards = [
{ t: 'חוט סביב הגלגל', k: 'c', why: 'החוט הוא קו סביב הגלגל, כלומר אורך. זה המעגל וההיקף.' },
{ t: 'הדשא בתוך המסלול', k: 'd', why: 'הדשא ממלא את מה שבפנים, כלומר שטח. זה העיגול.' },
{ t: 'שפת הכוס', k: 'c', why: 'שפה היא קו סביב הפתח. זה המעגל וההיקף.' },
{ t: 'תחתית הכוס', k: 'd', why: 'התחתית היא משטח שלם, ולא רק קו. זה העיגול.' },
{ t: 'גדר סביב גן עגול', k: 'c', why: 'הגדר היא קו סביב הגן. זה המעגל וההיקף.' },
{ t: 'ריצוף הגן', k: 'd', why: 'ריצוף מכסה את כל השטח שבפנים. זה העיגול.' }
];
var pos = 0, lastX = 201, dragged = false;
ctx.draw(FOCUS
+ '<rect x="214" y="8" width="176" height="104" rx="12" fill="' + PAL.warmSoft + '" stroke="' + PAL.dark + '" stroke-width="2"/>'
+ '<rect x="12" y="8" width="176" height="104" rx="12" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
+ heText('zoneC', 302, 52, 'מעגל · היקף', 17) + heText('zoneCsub', 302, 78, 'קו, נמדד באורך', 13, PAL.dark)
+ heText('zoneD', 100, 52, 'עיגול · שטח', 17) + heText('zoneDsub', 100, 78, 'מה שבפנים, ריבועי', 13, PAL.dark)
+ '<g id="card" tabindex="0" role="button" aria-label="" style="cursor:grab"><rect x="-96" y="-24" width="192" height="48" rx="10" fill="#fff" stroke="' + PAL.main + '" stroke-width="3"/>'
+ heText('cardText', 0, 6, '', 17) + '</g>');
var card = ctx.el('card');
function paintSort() {
var c = cards[pos];
attrs(card, { transform: 'translate(201 156)', 'aria-label': c ? 'כרטיס: ' + c.t + '. חץ ימינה למעגל, חץ שמאלה לעיגול' : 'כל הכרטיסים מסווגים' });
ctx.el('cardText').textContent = c ? c.t : 'כל 6 הכרטיסים מסווגים';
ctx.caption('מסווגים ' + m(String(pos)) + ' מתוך ' + m('6'));
}
function classify(kind) {
var c = cards[pos];
if (!c) return;
if (kind === c.k) {
pos++; paintSort();
if (pos === cards.length) { ctx.note('6 מתוך 6. מעגל הוא הקו, עיגול הוא הקו יחד עם השטח שבתוכו.', 'good'); ctx.solved(); }
else ctx.note('נכון. ' + c.why, 'good');
} else {
paintSort();
ctx.note('הכרטיס חוזר. ' + c.why);
}
}
card.addEventListener('keydown', function (event) {
if (event.key === 'ArrowRight') { event.preventDefault(); classify('c'); }
else if (event.key === 'ArrowLeft') { event.preventDefault(); classify('d'); }
else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); ctx.note('סווג בחץ ימינה למעגל, בחץ שמאלה לעיגול, או בכפתורים שמתחת.'); }
});
ctx.drag(card, {
start: function () { lastX = 201; dragged = false; },
move: function (x) { dragged = true; lastX = clamp(x, 105, 297); card.setAttribute('transform', 'translate(' + lastX + ' 156)'); },
end: function () {
if (dragged && Math.abs(lastX - 201) > 40) classify(lastX > 201 ? 'c' : 'd'); else paintSort();
card.setAttribute('transform', 'translate(201 156)');
}
});
ctx.button('מעגל · היקף (חץ ימינה)', function () { classify('c'); }, { id: 'sortC', target: 'sortC', ghost: true });
ctx.button('עיגול · שטח (חץ שמאלה)', function () { classify('d'); }, { id: 'sortD', ghost: true });
paintSort();
}

/* סצנה 2: רדיוס מול קוטר */
function radiusScene(ctx) {
var r = 3, hit = { a: false, b: false };
var CX = 150, CY = 100, U = 11;
ctx.draw(FOCUS + '<circle id="rc" cx="' + CX + '" cy="' + CY + '" r="33" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
+ '<line id="dl" x1="0" y1="' + CY + '" x2="0" y2="' + CY + '" stroke="' + PAL.dark + '" stroke-width="2" stroke-dasharray="6 4"/>'
+ '<line id="rl" x1="' + CX + '" y1="' + CY + '" x2="' + CX + '" y2="' + CY + '" stroke="' + BAD + '" stroke-width="4"/>'
+ handleNode('rh', 'הרדיוס: חצים משנים ב־1, בית וסוף לקצוות', 1, 8, r) + mathText('dLab', 320, 88, '', 22) + mathText('rLab', 320, 120, '', 22));
var box = ctx.extra('<div class="stepper">' + stepper('rad', 'רדיוס', '3') + '</div>'
+ '<div class="sceneStrip" style="margin-top:8px;grid-template-columns:1fr 1fr"><div><b>היקף</b><span id="calcP" dir="ltr"></span></div><div><b>שטח</b><span id="calcS" dir="ltr"></span></div></div>'
+ '<div id="goals" style="font-size:13px;text-align:center;margin-top:8px"></div>');
var handle = ctx.el('rh');
function paintRadius() {
var hx = CX + r * U;
attrs(handle, { transform: 'translate(' + hx + ' ' + CY + ')', 'aria-valuenow': r, 'aria-valuetext': 'רדיוס ' + r + ', קוטר ' + (2 * r) });
ctx.el('rc').setAttribute('r', r * U);
attrs(ctx.el('rl'), { x2: hx });
attrs(ctx.el('dl'), { x1: CX - r * U, x2: hx });
ctx.el('dLab').textContent = 'd = ' + (2 * r);
ctx.el('rLab').textContent = 'r = ' + r;
box.querySelector('#radValue').textContent = r;
box.querySelector('#calcP').textContent = 'P = π · ' + (2 * r) + ' = ' + (2 * r) + 'π';
box.querySelector('#calcS').textContent = 'r = ' + (2 * r) + ' ÷ 2 = ' + r + ', S = π · ' + r + '² = ' + (r * r) + 'π';
box.querySelector('#goals').textContent = (hit.a ? '✓' : '○') + ' d = 10   ' + (hit.b ? '✓' : '○') + ' d = 14';
ctx.caption(m('d = 2 · r') + ' · ' + m('r = d ÷ 2'));
}
function setRadius(value) {
r = clamp(Math.round(value), 1, 8); paintRadius();
if (r === 5) { hit.a = true; ctx.note('קוטר ' + m('10') + ' נותן רדיוס ' + m('5') + ', ולא ' + m('10') + '. עכשיו מצא קוטר ' + m('14') + '.', 'good'); paintRadius(); }
else if (r === 7) { hit.b = true; ctx.note('קוטר ' + m('14') + ' נותן רדיוס ' + m('7') + ': ' + m('14 ÷ 2 = 7') + '.', 'good'); paintRadius(); }
else ctx.note('כרגע קוטר ' + m(String(2 * r)) + ' ורדיוס ' + m(String(r)) + '. מצא את הרדיוס שבו הקוטר ' + m('10') + ', ואחר כך ' + m('14') + '.');
if (hit.a && hit.b) { ctx.note('שני היעדים הושלמו: מחלקים קוטר ב־' + m('2') + ' לפני שמציבים בשטח.', 'good'); ctx.solved(); }
}
box.querySelector('#radMinus').addEventListener('click', function () { setRadius(r - 1); });
box.querySelector('#radPlus').addEventListener('click', function () { setRadius(r + 1); });
wireKeys(handle, function () { return r; }, setRadius, 1, 8, 1);
ctx.drag(handle, { start: function () {}, move: function (x) { var next = clamp(Math.round((x - CX) / U), 1, 8); if (next !== r) setRadius(next); } });
ctx.button('רדיוס קטן יותר', function () { setRadius(r - 1); }, { id: 'radLess', ghost: true });
ctx.button('רדיוס גדול יותר', function () { setRadius(r + 1); }, { id: 'radMore', target: 'radMore', ghost: true });
paintRadius();
}

/* סצנה 3: היקף ושטח זה לצד זה */
function sideScene(ctx) {
var r = 1, rows = {};
var CX = 110, CY = 100, U = 10;
ctx.draw(FOCUS + '<circle id="sc" cx="' + CX + '" cy="' + CY + '" r="10" fill="' + PAL.soft + '" stroke="' + PAL.dark + '" stroke-width="5"/>'
+ handleNode('sh', 'הרדיוס: חצים משנים ב־1, בית וסוף לקצוות', 1, 8, r) + mathText('pLab', 310, 80, '', 20) + mathText('sLab', 310, 120, '', 20));
var box = ctx.extra('<div class="stepper">' + stepper('side', 'רדיוס', '1') + '</div><div id="sideTable" style="font-size:13px;text-align:center;margin-top:8px"></div>');
var handle = ctx.el('sh');
function sideRows() { return Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }); }
function paintSide() {
var hx = CX + r * U;
attrs(handle, { transform: 'translate(' + hx + ' ' + CY + ')', 'aria-valuenow': r });
ctx.el('sc').setAttribute('r', r * U);
ctx.el('pLab').textContent = 'P = ' + (2 * r) + 'π';
ctx.el('sLab').textContent = 'S = ' + (r * r) + 'π';
box.querySelector('#sideValue').textContent = r;
var list = sideRows();
box.querySelector('#sideTable').innerHTML = list.length ? '<table style="margin:auto;border-collapse:collapse"><caption>הערכים שבדקת</caption><thead><tr><th style="padding:3px 8px">רדיוס</th><th style="padding:3px 8px">היקף בס״מ</th><th style="padding:3px 8px">שטח בסמ״ר</th><th style="padding:3px 8px">המספרים</th></tr></thead><tbody>' + list.map(function (k) {
var cmp = k * k > 2 * k ? 'S גדול' : (k * k === 2 * k ? 'שווים' : 'S קטן');
return '<tr><td>' + bdi(String(k)) + '</td><td>' + bdi((2 * k) + 'π') + '</td><td>' + bdi((k * k) + 'π') + '</td><td>' + cmp + '</td></tr>';
}).join('') + '</tbody></table>' : 'לחץ על הוסף לטבלה כדי לשמור שורה.';
ctx.caption(m('P = 2π · r') + ' ס״מ · ' + m('S = π · r²') + ' סמ״ר');
}
function setSide(value) { r = clamp(Math.round(value), 1, 8); paintSide(); ctx.note('ברדיוס ' + m(String(r)) + ': ' + m('P = ' + (2 * r) + 'π') + ' ס״מ, ' + m('S = ' + (r * r) + 'π') + ' סמ״ר. הוסף לטבלה כדי לשמור.'); }
function addRow() {
rows[r] = true; paintSide();
var list = sideRows(), big = list.filter(function (k) { return k > 2; }).length;
if (r === 2) ctx.note('ברדיוס ' + m('2') + ' שני המספרים שווים, ' + m('4π') + ', אבל אורך אינו שטח: לא משווים סנטימטרים לסנטימטרים רבועים.');
else if (r === 1) ctx.note('ברדיוס ' + m('1') + ' המספר של ההיקף ' + m('2π') + ' גדול מזה של השטח ' + m('π') + '. ההשוואה היא רק במספרים, כי היחידות שונות.');
else ctx.note('ברדיוס ' + m(String(r)) + ' המספר של השטח ' + m((r * r) + 'π') + ' גדול מזה של ההיקף ' + m((2 * r) + 'π') + '. אבל מדובר בסמ״ר ובס״מ, אז זו השוואה של מספרים בלבד.', 'good');
if (list.length >= 3 && big >= 1) { ctx.note('בדקת ' + m(String(list.length)) + ' ערכים ומצאת רדיוס שבו מספר השטח גדול. לשני הערכים אין אותה יחידה.', 'good'); ctx.solved(); }
}
box.querySelector('#sideMinus').addEventListener('click', function () { setSide(r - 1); });
box.querySelector('#sidePlus').addEventListener('click', function () { setSide(r + 1); });
wireKeys(handle, function () { return r; }, setSide, 1, 8, 1);
handle.addEventListener('keydown', function (event) { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); addRow(); } });
ctx.drag(handle, { start: function () {}, move: function (x) { var next = clamp(Math.round((x - CX) / U), 1, 8); if (next !== r) setSide(next); } });
ctx.button('רדיוס קטן יותר', function () { setSide(r - 1); }, { id: 'sideLess', ghost: true });
ctx.button('רדיוס גדול יותר', function () { setSide(r + 1); }, { id: 'sideMore', ghost: true });
ctx.button('הוסף לטבלה', addRow, { id: 'sideAdd', target: 'sideAdd' });
paintSide();
}

/* סצנה 4: מיתר או קוטר */
var PTS = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [-4, -3], [-3, -4], [0, -5], [3, -4], [4, -3]];
function ptText(i) { return '(' + num(PTS[i][0]) + ', ' + num(PTS[i][1]) + ')'; }
function chordScene(ctx) {
var CX = 201, CY = 150, U = 24;
var at = { a: 0, b: 2 }, rec = {}, labeled = false;
function px(i) { return CX + PTS[i][0] * U; }
function py(i) { return CY - PTS[i][1] * U; }
var dots = '';
PTS.forEach(function (p, i) { dots += '<circle cx="' + px(i) + '" cy="' + py(i) + '" r="3.5" fill="' + PAL.ink + '"/>'; });
ctx.draw(FOCUS + '<path d="M' + (CX - 135) + ' ' + CY + 'H' + (CX + 135) + 'M' + CX + ' ' + (CY - 135) + 'V' + (CY + 135) + '" stroke="' + PAL.line + '" stroke-width="1.5" fill="none"/>'
+ '<circle cx="' + CX + '" cy="' + CY + '" r="' + (5 * U) + '" fill="none" stroke="' + PAL.main + '" stroke-width="3"/>' + dots
+ '<circle cx="' + CX + '" cy="' + CY + '" r="3" fill="' + PAL.ink + '"/><g id="chords"></g>'
+ mathText('axX', CX + 128, CY - 6, 'x', 14) + mathText('axY', CX + 10, CY - 128, 'y', 14)
+ handleNode('hA', 'נקודה A: חצים מזיזים לנקודה שלמה הבאה', 0, 11, at.a, '#fde68a') + handleNode('hB', 'נקודה B: חצים מזיזים לנקודה שלמה הבאה', 0, 11, at.b, '#bbf7d0')
+ '<text id="lblA" font-size="15" font-weight="700" fill="' + PAL.ink + '" text-anchor="middle">A</text><text id="lblB" font-size="15" font-weight="700" fill="' + PAL.ink + '" text-anchor="middle">B</text>');
var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:1fr 1fr"><div><b>A</b><span id="pa" dir="ltr"></span></div><div><b>B</b><span id="pb" dir="ltr"></span></div></div>'
+ '<div class="sceneStrip" style="margin-top:8px"><b>אורך המיתר</b><span id="clen" dir="ltr"></span></div><div id="cprog" style="font-size:13px;text-align:center;margin-top:8px"></div>');
var nodes = { a: ctx.el('hA'), b: ctx.el('hB') };
function other(w) { return w === 'a' ? 'b' : 'a'; }
function lengthInfo() {
var dx = Math.abs(PTS[at.a][0] - PTS[at.b][0]), dy = Math.abs(PTS[at.a][1] - PTS[at.b][1]), sq = dx * dx + dy * dy, root = Math.sqrt(sq);
return { sq: sq, root: root, text: '√(' + dx + '² + ' + dy + '²) = √' + sq + (Number.isInteger(root) ? ' = ' + root : ' ≈ ' + root.toFixed(2)) };
}
function isDia() { return (at.a + 6) % 12 === at.b; }
function paintChord() {
var layer = '';
Object.keys(rec).forEach(function (key) {
var parts = key.split('-').map(Number);
layer += '<line x1="' + px(parts[0]) + '" y1="' + py(parts[0]) + '" x2="' + px(parts[1]) + '" y2="' + py(parts[1]) + '" stroke="#94a3b8" stroke-width="2"/>';
});
layer += '<line x1="' + px(at.a) + '" y1="' + py(at.a) + '" x2="' + px(at.b) + '" y2="' + py(at.b) + '" stroke="' + (isDia() ? BAD : PAL.dark) + '" stroke-width="4"/>';
ctx.el('chords').innerHTML = layer;
['a', 'b'].forEach(function (w) {
attrs(nodes[w], { transform: 'translate(' + px(at[w]) + ' ' + py(at[w]) + ')', 'aria-valuenow': at[w], 'aria-valuetext': (w === 'a' ? 'A ' : 'B ') + ptText(at[w]) });
var lab = ctx.el(w === 'a' ? 'lblA' : 'lblB');
attrs(lab, { x: px(at[w]), y: py(at[w]) - 20 });
lab.textContent = w === 'a' ? 'A' : 'B';
});
box.querySelector('#pa').textContent = ptText(at.a);
box.querySelector('#pb').textContent = ptText(at.b);
box.querySelector('#clen').textContent = lengthInfo().text;
box.querySelector('#cprog').textContent = 'נרשמו ' + Object.keys(rec).length + ' מתוך 3 מיתרים' + (labeled ? ' · קוטר תויג ✓' : '');
ctx.caption('מעגל ברדיוס ' + m('5') + ' ומרכז בראשית. ' + m('d = 2 · 5 = 10'));
}
function setAt(w, index) {
var n = ((index % 12) + 12) % 12;
if (n === at[other(w)]) return;
at[w] = n; paintChord();
ctx.note('המיתר מ־' + m(ptText(at.a)) + ' אל ' + m(ptText(at.b)) + ': ' + m(lengthInfo().text) + '.');
}
function step(w, delta) {
var n = (at[w] + delta + 12) % 12;
if (n === at[other(w)]) n = (n + delta + 12) % 12;
setAt(w, n);
}
function record() {
var key = Math.min(at.a, at.b) + '-' + Math.max(at.a, at.b);
rec[key] = true; paintChord();
return key;
}
function check() {
if (Object.keys(rec).length >= 3 && labeled) { ctx.note('מצאת שלושה מיתרים ותייגת קוטר. הקוטר הוא המיתר שעובר במרכז, והוא הארוך ביותר.', 'good'); ctx.solved(); }
}
function recordOnly() {
record();
var len = lengthInfo();
ctx.note('נרשם מיתר באורך ' + m(Number.isInteger(len.root) ? String(len.root) : len.root.toFixed(2)) + '. ' + (isDia() ? 'שים לב: הוא עובר במרכז.' : 'הוא אינו עובר במרכז ולכן קצר מ־' + m('10') + '.'));
check();
}
function labelDia() {
record();
var len = lengthInfo();
if (isDia()) { labeled = true; paintChord(); ctx.note('נכון: המיתר מ־' + m(ptText(at.a)) + ' אל ' + m(ptText(at.b)) + ' עובר במרכז, ' + m(len.text) + '. זה קוטר.', 'good'); }
else ctx.note('זה לא קוטר: אורכו ' + m(Number.isInteger(len.root) ? String(len.root) : len.root.toFixed(2)) + ' וקטן מ־' + m('10') + '. קוטר עובר במרכז ושווה ל־' + m('2 · 5') + '.');
check();
}
[['a', 'hA'], ['b', 'hB']].forEach(function (pair) {
var w = pair[0], node = nodes[w];
wireKeys(node, function () { return at[w]; }, function (v) { setAt(w, v); }, 0, 11, 1);
node.addEventListener('keydown', function (event) { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); recordOnly(); } });
ctx.drag(node, { start: function () {}, move: function (x, y) {
var best = -1, bestD = 1e9;
PTS.forEach(function (p, i) { if (i === at[other(w)]) return; var d = (px(i) - x) * (px(i) - x) + (py(i) - y) * (py(i) - y); if (d < bestD) { bestD = d; best = i; } });
if (best >= 0 && best !== at[w]) setAt(w, best);
} });
});
ctx.button('A: הנקודה הבאה', function () { step('a', 1); }, { id: 'chA1', ghost: true });
ctx.button('A: הנקודה הקודמת', function () { step('a', -1); }, { id: 'chA2', ghost: true });
ctx.button('B: הנקודה הבאה', function () { step('b', 1); }, { id: 'chB1', ghost: true });
ctx.button('B: הנקודה הקודמת', function () { step('b', -1); }, { id: 'chB2', ghost: true });
ctx.button('רשום את המיתר', recordOnly, { id: 'chRec', target: 'chRec' });
ctx.button('זה קוטר', labelDia, { id: 'chDia', ghost: true });
paintChord();
}

/* סצנה 5: סיכום נחשף */
function summaryScene(ctx) {
var shown = [false, false, false];
var rowsData = [['שפה', 'P = 2π · r'], ['שטח', 'S = π · r²'], ['קוטר', 'r = d ÷ 2']];
ctx.draw(FOCUS + rowsData.map(function (row, i) {
return '<g id="sumRow' + i + '"><rect x="26" y="' + (10 + i * 40) + '" width="350" height="34" rx="9" fill="' + PAL.soft + '"/>'
+ heText('sumLabel' + i, 330, 33 + i * 40, row[0] + ' ←', 16) + mathText('sumMath' + i, 150, 33 + i * 40, '', 18) + '</g>';
}).join(''));
function paintSum() {
rowsData.forEach(function (row, i) { ctx.el('sumMath' + i).textContent = shown[i] ? row[1] : '?'; });
ctx.caption('נחשפו ' + m(String(shown.filter(Boolean).length)) + ' מתוך ' + m('3'));
}
rowsData.forEach(function (row, i) {
ctx.button('חשוף: ' + row[0], function () {
shown[i] = true; paintSum();
ctx.note(['שפה היא קו, ולכן אורך: ' + m('2π · r') + ' בס״מ.', 'שטח הוא מה שבפנים: ' + m('π · r²') + ' בסמ״ר, ורק הרדיוס בריבוע.', 'קוטר נותן רדיוס כשמחלקים ב־' + m('2') + ' לפני שמציבים.'][i]);
if (shown.every(Boolean)) { ctx.note('שלוש השורות נחשפו. שמור: שפה מול שטח, ורדיוס מול קוטר.', 'good'); ctx.solved(); }
}, { id: 'sum' + i, ghost: i > 0, target: i === 0 ? 'sum0' : undefined });
});
paintSum();
}

var steps = [
{ mode: 'intro', tA: 'מעגל, עיגול והמיתר החבוי', sub: 'חבל סביב מגש עגול: איפה החבל ואיפה הפיצה?', tip: 'שלום, אני אליהו. החבל הוא המעגל והפיצה היא העיגול. נגלה איך מודדים כל אחד מהם.',
eq: m('P = 2π · r'), emoji: '🍕', art: '<svg viewBox="0 0 120 100" role="img" aria-label="עיגול צהוב עם שפה עבה"><circle cx="60" cy="50" r="38" fill="#fde68a" stroke="#b45309" stroke-width="6"/></svg>',
note: 'נסווג, נשנה רדיוס, נשווה היקף ושטח ונחפש מיתרים. אפשר לפעול בגרירה, בכפתורים או במקלדת.', cue: 'מוכן לגלות את המעגל?', btn: 'בוא נתחיל ←' },
{ mode: 'scene', tA: 'מעגל או עיגול?', sub: 'סווג שישה כרטיסים: קו סביב הוא מעגל והיקף, שטח שבפנים הוא עיגול. גרור את הכרטיס, לחץ על הכפתורים, או השתמש בחצים במקלדת.', tip: 'חוט וגדר הם קווים. דשא וריצוף ממלאים שטח. שאל מה נמדד.',
aspect: [402, 200], alt: 'שני אזורים: מעגל והיקף מימין, עיגול ושטח משמאל, וכרטיס אחד שמסווגים', cue: 'סווג נכון את כל ששת הכרטיסים', cueDone: 'שישה מתוך שישה. אפשר להמשיך ←', btn: 'המשך ←', nudge: { target: 'sortC', text: 'בחר מעגל או עיגול בכפתורים, או בחץ ימינה ושמאלה.' }, setup: sortScene },
{ mode: 'quiz', tA: 'מה נמדד?', sub: 'גדר סביב גן עגול ברדיוס ' + m('3') + ' מ׳. מה נמדד ובאיזו יחידה?', tip: 'גדר היא קו. איזו יחידה מתאימה לקו?', btn: 'המשך ←',
win: 'נכון. גדר היא קו, והיקף נמדד ביחידות אורך.', wrongSay: 'שאל אם הגדר היא קו או שטח, ואז בחר את היחידה המתאימה.',
opts: [
{ t: 'אורך, במטרים: ' + m('6π') + ' מ׳', c: true, f: 'נכון: ' + m('P = 2π · 3 = 6π') + ' מ׳. הגדר היא קו ולכן אורך.' },
{ t: 'שטח, במ״ר', f: 'הגדר היא קו, ולכן נמדד אורך. שטח היה נמדד אילו רצו לרצף את הגן.' },
{ t: 'נפח, במ״ק', f: 'אין כאן עומק, ולכן אין נפח. גדר סביב גן היא קו.' },
{ t: 'אורך, במ״ר', f: 'אורך נמדד ביחידות אורך כמו מטר. מ״ר הם יחידות שטח.' }
], hints: ['הגדר עוברת סביב הגן: קו או שטח?', 'אורך נמדד במטרים, שטח במטרים רבועים.', 'היקף: ' + m('2π · r') + ' עם ' + m('r = 3') + '.'] },
{ mode: 'scene', tA: 'רדיוס מול קוטר', sub: 'שנה את הרדיוס בגרירה, בכפתורי פלוס ומינוס, או בחצים במקלדת. מצא את הרדיוס כשהקוטר ' + m('10') + ', ואחר כך כשהקוטר ' + m('14') + '.', tip: 'הקוטר הוא פי שניים מהרדיוס. חלק ב־2 לפני שמציבים בשטח.',
aspect: [402, 200], alt: 'מעגל עם רדיוס אדום וקוטר מקווקו וידית לשינוי הרדיוס', cue: 'מצא d = 10 ואחר כך d = 14', cueDone: 'שני היעדים הושלמו. אפשר להמשיך ←', btn: 'המשך ←', nudge: { target: 'radMore', text: 'הגדל את הרדיוס עד שהקוטר 10, ואחר כך עד 14.' }, setup: radiusScene },
{ mode: 'quiz', tA: 'שטח מקוטר', sub: 'קוטר העיגול ' + m('10') + ' ס״מ. מה שטחו?', tip: 'קיבלת קוטר. מה הרדיוס?', btn: 'המשך ←',
win: 'נכון. מחלקים את הקוטר ב־2 ואז מעלים את הרדיוס בריבוע.', wrongSay: 'מצא קודם את הרדיוס, ואז העלה אותו בריבוע.',
opts: [
{ t: m('25π') + ' סמ״ר', c: true, f: 'נכון: ' + m('r = 10 ÷ 2 = 5') + ' ו־' + m('S = π · 5² = 25π') + ' סמ״ר.' },
{ t: m('100π') + ' סמ״ר', f: '10 הוא קוטר, והרדיוס 5. העלית את הקוטר בריבוע.' },
{ t: m('50π') + ' סמ״ר', f: 'מעלים רק את הרדיוס בריבוע, כלומר ' + m('5 · 5') + ', ולא ' + m('5 · 10') + '.' },
{ t: m('10π') + ' סמ״ר', f: 'זה ההיקף ' + m('π · d = 10π') + ' ולא השטח. נשאלת על השטח, ביחידות סמ״ר.' }
], hints: ['מה הרדיוס כשהקוטר ' + m('10') + '?', 'שטח: ' + m('S = π · r²') + '.', 'חשב ' + m('5 · 5') + ' והשאר ' + m('π') + '.'] },
{ mode: 'scene', tA: 'היקף ושטח זה לצד זה', sub: 'שנה רדיוס בגרירה, בכפתורים או בחצים, והוסף לפחות שלושה ערכים לטבלה. מצא רדיוס שבו מספר השטח גדול ממספר ההיקף.', tip: 'לשני הערכים אין אותה יחידה: ס״מ מול סמ״ר. משווים רק את המספרים.',
aspect: [402, 200], alt: 'עיגול עם שפה עבה וידית רדיוס, ולצידו הערכים P ו־S', cue: 'הוסף שלושה ערכים לטבלה', cueDone: 'מצאת רדיוס שבו השטח גדול. אפשר להמשיך ←', btn: 'המשך ←', nudge: { target: 'sideAdd', text: 'שנה רדיוס ולחץ על הוסף לטבלה, שלוש פעמים.' }, setup: sideScene },
{ mode: 'quiz', tA: 'היקף עם קירוב', sub: 'רדיוס העיגול ' + m('7') + ' ס״מ. מה ההיקף, בקירוב ' + m('π ≈ 3.14') + '?', tip: 'היקף הוא 2πr. הצב ' + m('3.14') + ' רק בסוף.', btn: 'המשך ←',
win: 'נכון. 2 כפול 3.14 כפול 7 נותן 43.96 ס״מ.', wrongSay: 'היקף הוא אורך: כפול 2, ורדיוס בלי ריבוע.',
opts: [
{ t: m('43.96') + ' ס״מ', c: true, f: 'נכון: ' + m('2 · 3.14 · 7 = 43.96') + ' ס״מ, בצורה מדויקת ' + m('14π') + '.' },
{ t: m('153.86') + ' ס״מ', f: 'חישבת שטח: ' + m('3.14 · 49 = 153.86') + '. כאן מבקשים היקף.' },
{ t: m('21.98') + ' ס״מ', f: 'חישבת ' + m('π · r = 3.14 · 7') + ' בלי לכפול ב־2. היקף הוא ' + m('2π · r') + '.' },
{ t: m('307.72') + ' ס״מ', f: 'העלית את הרדיוס בריבוע וגם כפלת ב־2: ' + m('2 · 3.14 · 49') + '. בהיקף אין ריבוע.' }
], hints: ['היקף הוא אורך השפה.', 'הנוסחה: ' + m('P = 2π · r') + '.', 'חשב ' + m('2 · 3.14 = 6.28') + ' ואז כפול ' + m('7') + '.'] },
{ mode: 'scene', tA: 'מיתר או קוטר?', sub: 'במעגל ברדיוס ' + m('5') + ' הזז את A ואת B בגרירה, בכפתורי הנקודה הבאה והקודמת או בחצים. רשום שלושה מיתרים ותייג אחד כקוטר.', tip: 'מיתר מחבר שתי נקודות על המעגל. רק מיתר דרך המרכז הוא קוטר.',
aspect: [402, 300], alt: 'מעגל ברדיוס חמש במערכת צירים עם שתי נקודות A ו־B על המעגל והמיתר ביניהן', cue: 'רשום שלושה מיתרים ותייג קוטר', cueDone: 'שלושה מיתרים וקוטר מתוייג. אפשר להמשיך ←', btn: 'המשך ←', nudge: { target: 'chRec', text: 'הזז את הנקודות ולחץ על רשום את המיתר.' }, setup: chordScene },
{ mode: 'quiz', tA: 'מיתר וקוטר', sub: 'במעגל ברדיוס ' + m('5') + ' יש מיתר באורך ' + m('8') + '. האם הוא קוטר?', tip: 'מה אורך הקוטר כשהרדיוס ' + m('5') + '?', btn: 'המשך ←',
win: 'נכון. הקוטר הוא 10 והוא המיתר הארוך ביותר.', wrongSay: 'חשב את הקוטר ' + m('2r') + ' והשווה לאורך המיתר.',
opts: [
{ t: 'לא, כי הקוטר ' + m('10') + ' הוא המיתר הארוך ביותר', c: true, f: 'נכון: ' + m('d = 2 · 5 = 10') + ', ומיתר באורך ' + m('8') + ' קצר ממנו, ולכן אינו קוטר.' },
{ t: 'כן, כי כל מיתר שווה לקוטר', f: 'רק מיתר דרך המרכז שווה לקוטר. שאר המיתרים קצרים ממנו.' },
{ t: 'כן, כי ' + m('8') + ' קרוב ל־' + m('10'), f: 'הקוטר הוא בדיוק ' + m('2r = 10') + '. קרוב אינו שווה.' },
{ t: 'לא, כי הקוטר ' + m('5') + ' קטן מ־' + m('8'), f: '5 הוא הרדיוס. הקוטר הוא ' + m('2 · 5 = 10') + '.' }
], hints: ['מה אורך הקוטר כשהרדיוס ' + m('5') + '?', 'הקוטר הוא המיתר הארוך ביותר.', 'האם ' + m('8') + ' שווה ל־' + m('10') + '?'] },
{ mode: 'scene', tA: 'חושפים את הסיכום', sub: 'חשוף את שלוש השורות בכפתורים או במקלדת.', tip: 'שפה, שטח וקוטר: שלושה כללים שמסכמים את הכול.',
aspect: [402, 130], alt: 'שלוש שורות סיכום שנחשפות: שפה, שטח וקוטר', cue: 'חשוף את שלוש השורות', cueDone: 'כל השורות נחשפו. אפשר להמשיך ←', btn: 'לסיכום ←', nudge: { target: 'sum0', text: 'לחץ על חשוף ליד כל שורה.' }, setup: summaryScene },
{ mode: 'finish', tA: 'סיימת את המעגל והעיגול', sub: 'שפה מודדים באורך, שטח בריבוע, וקוטר מחלקים ב־2.', tip: 'כל הכבוד. עכשיו אתה יודע מה נמדד לפני שבוחרים נוסחה.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
finalLead: 'שלושה כללים וחמש טעויות שעקפת: קוטר במקום רדיוס, בלבול בין היקף לשטח, ריבוע של 2r, יחידות שגויות ומיתר שאינו קוטר.',
formula: 'שפה ← ' + m('P = 2π · r') + ' · שטח ← ' + m('S = π · r²') + ' · קוטר ← ' + m('r = d ÷ 2') + ' · מיתר דרך המרכז הוא קוטר ' + m('d = 2r') }
];
window.NoamGame.boot({
slug: 'circle-area-circumference-grade8', mascot: 'אליהו', steps: steps,
skills: [
{ step: 2, name: 'זיהוי אורך מול שטח', math: 'P = 2π · r' },
{ step: 4, name: 'שטח מקוטר', math: 'S = π · (d ÷ 2)²' },
{ step: 6, name: 'היקף עם קירוב', math: '2 · 3.14 · 7 = 43.96' },
{ step: 8, name: 'מיתר וקוטר', math: 'd = 2r = 10' }
],
bonus: {
label: 'מכונת הבקשות', closeLabel: 'סגור את המכונה', hint: 'חשב רק את מה שמבקשים, והזן את המקדם של ' + m('π') + '.',
setup: function (box, ctx) {
var rr = 1, useD = false, askS = false, guess = 0, answer = 0;
box.innerHTML = '<div class="bTitle">מכונת הבקשות</div><div class="bSub" data-question></div><div class="bChip" data-chip dir="ltr"></div>'
+ '<div class="stepper" dir="ltr"><div class="unit"><button type="button" data-d="-10" aria-label="הקטן את המקדם בעשר" style="min-width:44px;min-height:44px">\u221210</button><button type="button" data-d="-1" aria-label="הקטן את המקדם באחד" style="min-width:44px;min-height:44px">\u22121</button>'
+ '<bdi class="var math" data-guess dir="ltr"></bdi><button type="button" data-d="1" aria-label="הגדל את המקדם באחד" style="min-width:44px;min-height:44px">+1</button><button type="button" data-d="10" aria-label="הגדל את המקדם בעשר" style="min-width:44px;min-height:44px">+10</button></div></div>'
+ '<div class="bForms" data-forms hidden></div><div class="bOk" data-ok role="status" hidden></div><button type="button" class="bDice" data-check style="min-width:44px;min-height:44px">בדוק</button><button type="button" class="bDice" data-new style="min-width:44px;min-height:44px">תרגיל חדש ↻</button>';
function updateGuess() { box.querySelector('[data-guess]').textContent = guess + 'π'; box.querySelector('[data-chip]').textContent = guess + 'π'; box.querySelector('[data-ok]').hidden = true; box.querySelector('[data-forms]').hidden = true; }
function randomise() {
rr = 1 + Math.floor(Math.random() * 9); useD = Math.random() < 0.5; askS = Math.random() < 0.5; guess = 0;
answer = askS ? rr * rr : 2 * rr;
box.querySelector('[data-question]').innerHTML = 'נתון ' + (useD ? 'קוטר ' + bdi(String(2 * rr)) : 'רדיוס ' + bdi(String(rr))) + ' ס״מ. מצא את ' + (askS ? 'השטח' : 'ההיקף') + '. התשובה ב' + (askS ? 'סמ״ר' : 'ס״מ') + ', כמכפלה של ' + bdi('π') + '.';
updateGuess();
}
function hint() {
var dd = 2 * rr;
if (askS && guess === dd * dd) return 'העלית את הקוטר בריבוע. מעלים בריבוע רק את הרדיוס.';
if (askS && guess === 2 * rr) return 'זה מקדם ההיקף. מבקשים את השטח, שבו מעלים את הרדיוס בריבוע.';
if (askS && guess === rr * dd) return 'מעלים בריבוע רק את הרדיוס: ' + rr + ' כפול ' + rr + ', ולא ' + rr + ' כפול ' + dd + '.';
if (!askS && guess === rr * rr) return 'זה מקדם השטח. מבקשים את ההיקף, שהוא קו ולא שטח.';
if (!askS && guess === rr) return 'חסר הכפל ב־2. היקף הוא 2 כפול הרדיוס כפול π.';
if (!askS && useD && guess === 2 * dd) return 'הקוטר כבר שווה ל־2r. עם קוטר, ההיקף הוא π כפול הקוטר, בלי עוד כפל ב־2.';
return 'עוד לא. בדוק מה מבקשים, את סוג היחידה, ואם נתון קוטר חלק אותו ב־2.';
}
box.querySelectorAll('[data-d]').forEach(function (bt) { bt.addEventListener('click', function () { guess = clamp(guess + Number(bt.getAttribute('data-d')), 0, 360); updateGuess(); }); });
box.querySelector('[data-check]').addEventListener('click', function () {
var correct = guess === answer, noteNode = box.querySelector('[data-ok]'); noteNode.hidden = false; noteNode.style.color = correct ? PAL.good : BAD;
noteNode.textContent = correct ? 'נכון! בחרת נוסחה לפי השאלה.' : hint();
if (correct) {
var way;
if (askS) way = useD ? 'r = ' + (2 * rr) + ' ÷ 2 = ' + rr + ', S = π · ' + rr + '² = ' + answer + 'π' : 'S = π · ' + rr + '² = ' + answer + 'π';
else way = useD ? 'P = π · ' + (2 * rr) + ' = ' + answer + 'π' : 'P = 2π · ' + rr + ' = ' + answer + 'π';
box.querySelector('[data-forms]').innerHTML = bdi(way) + ' ' + (askS ? 'סמ״ר' : 'ס״מ'); box.querySelector('[data-forms]').hidden = false;
}
ctx.sfx(correct ? 'correct' : 'error');
});
box.querySelector('[data-new]').addEventListener('click', randomise); randomise();
}
}
});
}());
