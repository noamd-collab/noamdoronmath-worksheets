/** כיתה ח׳, נושא 44: הוכחת דמיון משולשים (ז.ז) — נתון, נימוק, מסקנה וסדר קודקודים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var GOOD = '#166534', BAD = '#b91c1c', WARM = '#b45309';
  var DEG = Math.PI / 180;
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function txt(id, x, y, value, size, colour) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle"'
      + ' font-family="Secular One,sans-serif" font-size="' + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function points(pts) { return pts.map(function (p) { return p.x + ',' + p.y; }).join(' '); }
  function poly(id, pts, colour) {
    return '<polygon id="' + id + '" points="' + points(pts) + '" fill="' + PAL.soft + '" fill-opacity=".7" stroke="' + colour
      + '" stroke-width="3" stroke-linejoin="round"/>';
  }
  /** Triangle on a horizontal base: left vertex L, base length b, base angles aL and aR in degrees. */
  function tri(L, b, aL, aR) {
    var top = 180 - aL - aR, side = b * Math.sin(aR * DEG) / Math.sin(top * DEG);
    return [L, { x: L.x + b, y: L.y }, { x: L.x + side * Math.cos(aL * DEG), y: L.y - side * Math.sin(aL * DEG) }];
  }
  function sceneStyle() {
    return '<style>.tsHandle:focus-visible{outline:none}.tsHandle:focus-visible .tsDot{stroke:#b45309;stroke-width:7}'
      + '.tsControls{gap:8px;padding:10px 8px}.tsControls button{min-width:44px;min-height:44px}'
      + '.tsControls button:focus-visible,.tsCard:focus-visible,.tsRow:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.tsCard{min-height:44px;width:100%;text-align:start;margin:4px 0}'
      + '.tsRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px;margin:4px 0;border:2px solid #cbd5e1;border-radius:10px}'
      + '.tsRow .tsText{flex:1 1 150px}.tsRow button{min-width:44px;min-height:44px}</style>';
  }
  function handleMarkup(id, label, lo, hi, value) {
    return '<g id="' + id + '" class="tsHandle" tabindex="0" role="slider" aria-label="' + label
      + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + value
      + '" aria-valuetext="מוכן לשינוי" style="cursor:grab"><circle r="40" fill="transparent"/>'
      + '<circle class="tsDot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function pickerHTML(p, title, less, more) {
    return '<div class="sceneStrip tsControls"><b>' + title + '</b>'
      + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="' + p + 'Minus" aria-label="' + less + '">−</button>'
      + '<bdi class="var math" id="' + p + 'Value" dir="ltr" aria-live="polite" style="min-width:64px"></bdi>'
      + '<button type="button" id="' + p + 'Plus" aria-label="' + more + '">+</button></div></div></div>';
  }
  var HOW = '<div style="font-size:13px;width:100%">אפשר לגרור את הידית, ללחוץ על כפתורי + ו־−, או להתמקד בידית עם Tab ולשנות בחיצים. Enter או Space בודקים.</div>';
  function wirePicker(ctx, box, p, handle, cfg) {
    box.querySelector('#' + p + 'Minus').addEventListener('click', function () { cfg.set(cfg.get() - cfg.step); });
    box.querySelector('#' + p + 'Plus').addEventListener('click', function () { cfg.set(cfg.get() + cfg.step); });
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); cfg.set(cfg.get() + delta * cfg.step); }
      else if (event.key === 'Home') { event.preventDefault(); cfg.set(cfg.lo); }
      else if (event.key === 'End') { event.preventDefault(); cfg.set(cfg.hi); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); cfg.check(); }
    });
    ctx.drag(handle, { move: function (x) { cfg.set(cfg.project(x)); } });
  }
  function checkButton(ctx, id, label, aria, check) {
    var b = ctx.button(label, check, { id: id, target: id });
    b.style.minWidth = '160px'; b.style.minHeight = '48px';
    b.setAttribute('aria-label', aria);
    return b;
  }
  function success(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.solved();
    ctx.say('מצוין. הוכחה נשענת על נתונים ועל נימוק, לא על מראה השרטוט.', { mood: 'happy', attn: true });
  }

  /* סצנה 1: התאמת זוויות נתונות לבנות זוגן */
  function pairScene(ctx) {
    var names = ['D', 'E', 'F'], sel = { A: 0, B: 2 }, completed = false;
    var ac = 140 * Math.sin(65 * DEG) / Math.sin(80 * DEG);
    var left = [{ x: 30, y: 190 }, { x: 170, y: 190 }, { x: 30 + ac * Math.cos(35 * DEG), y: 190 - ac * Math.sin(35 * DEG) }];
    var right = [{ x: 232, y: 70 }, { x: 372, y: 70 }, { x: 232 + ac * Math.cos(35 * DEG), y: 70 + ac * Math.sin(35 * DEG) }];
    var pos = { E: right[0], D: right[1], F: right[2] };
    var ang = { E: 35, D: 65, F: 80 }, src = { A: 35, B: 65 }, from = { A: left[0], B: left[1] };
    var track = { A: 262, B: 330 };
    function trackSvg(k) {
      return '<line x1="70" y1="' + track[k] + '" x2="332" y2="' + track[k] + '" stroke="' + PAL.line + '" stroke-width="6"/>'
        + txt('ts' + k + 'name', 25, track[k] + 5, k + ' ↔', 17)
        + txt('ts' + k + 'd0', 70, track[k] + 30, 'D', 16) + txt('ts' + k + 'd1', 201, track[k] + 30, 'E', 16) + txt('ts' + k + 'd2', 332, track[k] + 30, 'F', 16);
    }
    ctx.draw(sceneStyle()
      + '<line id="tsLinkA" stroke-width="3" stroke-dasharray="5 5"/><line id="tsLinkB" stroke-width="3" stroke-dasharray="5 5"/>'
      + poly('tsLeft', left, PAL.ink) + poly('tsRight', right, PAL.main)
      + txt('tsA', 30, 212, 'A · 35°', 15) + txt('tsB', 170, 212, 'B · 65°', 15) + txt('tsC', left[2].x, left[2].y - 12, 'C · ?', 15)
      + txt('tsE', 232, 50, 'E · 35°', 15) + txt('tsD', 372, 50, 'D · 65°', 15) + txt('tsF', right[2].x, right[2].y + 24, 'F · ?', 15)
      + trackSvg('A') + trackSvg('B')
      + handleMarkup('tsHandleA', 'עם איזה קודקוד מתאימה הזווית של A; חיצים משנים, Enter או Space בודקים', 0, 2, sel.A)
      + handleMarkup('tsHandleB', 'עם איזה קודקוד מתאימה הזווית של B; חיצים משנים, Enter או Space בודקים', 0, 2, sel.B));
    var hA = ctx.el('tsHandleA'), hB = ctx.el('tsHandleB');
    var box = ctx.extra(pickerHTML('tsA', 'בת הזוג של A', 'הקודקוד הקודם עבור A', 'הקודקוד הבא עבור A')
      + pickerHTML('tsB', 'בת הזוג של B', 'הקודקוד הקודם עבור B', 'הקודקוד הבא עבור B')
      + '<div id="tsReadout" role="status" aria-live="polite" style="width:100%"></div>' + HOW);
    ctx.register('tsPairControls', box);
    function render() {
      var shown = '', good = 0;
      ['A', 'B'].forEach(function (k) {
        var n = names[sel[k]], same = src[k] === ang[n], handle = k === 'A' ? hA : hB;
        if (same) good += 1;
        attrs(handle, { transform: 'translate(' + (70 + 131 * sel[k]) + ' ' + track[k] + ')', 'aria-valuenow': sel[k],
          'aria-valuetext': k + ' מתאים ל־' + n + '; Enter או Space לבדיקה' });
        attrs(ctx.el('tsLink' + k), { x1: from[k].x, y1: from[k].y, x2: pos[n].x, y2: pos[n].y, stroke: same ? GOOD : BAD });
        box.querySelector('#ts' + k + 'Value').textContent = n;
        shown += (shown ? ' · ' : '') + k + ' ↔ ' + n;
      });
      box.querySelector('#tsReadout').innerHTML = 'ההתאמה שבחרת: ' + m(shown) + '. זוגות עם זוויות שוות: ' + m(String(good)) + '.';
      ctx.caption('נתון: ' + m('∠A = ∠E = 35°') + ' וגם ' + m('∠B = ∠D = 65°') + '.');
      if (!completed) ctx.note('התאם כל זווית נתונה לזווית שווה לה, לא לפי ימין ושמאל בדף. אחרי שני זוגות נכונים לחץ על בדוק.');
    }
    function setSel(k, v) { if (!completed) { sel[k] = clamp(Math.round(v), 0, 2); render(); } }
    function check() {
      if (completed) return;
      var a = ang[names[sel.A]] === 35, b = ang[names[sel.B]] === 65;
      if (a && b) {
        completed = true;
        ctx.el('tsC').textContent = 'C · 80°'; ctx.el('tsF').textContent = 'F · 80°';
        success(ctx, 'שני זוגות זוויות שוות: ' + m('∠A = ∠E = 35°') + ' ו־' + m('∠B = ∠D = 65°') + '. לכן המשולשים דומים לפי ז.ז, ' + m('△ABC ∼ △EDF')
          + '. הזווית השלישית בכל אחד: ' + m('180° − 35° − 65° = 80°') + '.');
      } else if (!a && !b) {
        ctx.sfx('error'); ctx.note('שני הזוגות שגויים. A בזווית 35 מעלות, לכן היא מתאימה ל־E; B בזווית 65 מעלות, לכן היא מתאימה ל־D.');
      } else if (!a) {
        ctx.sfx('error'); ctx.note('A בזווית 35 מעלות, ו־' + names[sel.A] + ' אינה 35 מעלות. מצא קודקוד בצד השני עם 35 מעלות.');
      } else {
        ctx.sfx('error'); ctx.note('A נכון. ל־B יש 65 מעלות, ו־' + names[sel.B] + ' אינה 65 מעלות. מצא את הקודקוד שבו הזווית 65 מעלות.');
      }
    }
    wirePicker(ctx, box, 'tsA', hA, { lo: 0, hi: 2, step: 1, get: function () { return sel.A; }, set: function (v) { setSel('A', v); }, check: check,
      project: function (x) { return (x - 70) / 131; } });
    wirePicker(ctx, box, 'tsB', hB, { lo: 0, hi: 2, step: 1, get: function () { return sel.B; }, set: function (v) { setSel('B', v); }, check: check,
      project: function (x) { return (x - 70) / 131; } });
    checkButton(ctx, 'tsPairCheck', 'בדוק ונמק', 'בדוק את שני זוגות הזוויות והצג נימוק', check);
    render();
  }

  /* סצנה 2: גזירת הזווית השלישית מסכום 180 */
  function thirdScene(ctx) {
    var val = { C: 55, F: 85 }, completed = false;
    var t1 = tri({ x: 25, y: 150 }, 130, 50, 60), t2 = tri({ x: 225, y: 150 }, 130, 50, 70);
    var track = { C: 215, F: 285 }, goal = { C: 70, F: 60 };
    function trackSvg(k) {
      return '<line x1="70" y1="' + track[k] + '" x2="332" y2="' + track[k] + '" stroke="' + PAL.line + '" stroke-width="6"/>'
        + txt('tr' + k + 'name', 25, track[k] + 5, k, 17)
        + txt('tr' + k + 'lo', 70, track[k] + 30, '30°', 14) + txt('tr' + k + 'hi', 332, track[k] + 30, '110°', 14);
    }
    ctx.draw(sceneStyle() + poly('trOne', t1, PAL.ink) + poly('trTwo', t2, PAL.main)
      + txt('trA', 25, 172, 'A · 50°', 15) + txt('trB', 155, 172, 'B · 60°', 15) + txt('trCl', t1[2].x, t1[2].y - 12, '', 15)
      + txt('trD', 225, 172, 'D · 50°', 15) + txt('trE', 355, 172, 'E · 70°', 15) + txt('trFl', t2[2].x, t2[2].y - 12, '', 15)
      + trackSvg('C') + trackSvg('F')
      + handleMarkup('trHandleC', 'הזווית החסרה C במשולש ABC; חיצים משנים במעלה אחת, Enter או Space בודקים', 30, 110, val.C)
      + handleMarkup('trHandleF', 'הזווית החסרה F במשולש DEF; חיצים משנים במעלה אחת, Enter או Space בודקים', 30, 110, val.F));
    var hC = ctx.el('trHandleC'), hF = ctx.el('trHandleF');
    var box = ctx.extra(pickerHTML('trC', 'זווית C', 'הקטן את C במעלה', 'הגדל את C במעלה')
      + pickerHTML('trF', 'זווית F', 'הקטן את F במעלה', 'הגדל את F במעלה')
      + '<div id="trReadout" role="status" aria-live="polite" style="width:100%"></div>' + HOW);
    ctx.register('tsThirdControls', box);
    function render() {
      var html = '';
      [['C', 'A', 'B', 50, 60, hC, 'trCl'], ['F', 'D', 'E', 50, 70, hF, 'trFl']].forEach(function (r) {
        var k = r[0], v = val[k];
        attrs(r[5], { transform: 'translate(' + (70 + (v - 30) * 262 / 80) + ' ' + track[k] + ')', 'aria-valuenow': v,
          'aria-valuetext': 'זווית ' + k + ' ' + v + ' מעלות; Enter או Space לבדיקה' });
        box.querySelector('#tr' + k + 'Value').textContent = v + '°';
        ctx.el(r[6]).textContent = k + ' · ' + v + '°';
        html += '<div>' + m(r[3] + '° + ' + r[4] + '° + ' + v + '° = ' + (r[3] + r[4] + v) + '°') + '</div>';
      });
      box.querySelector('#trReadout').innerHTML = 'סכום זוויות המשולש חייב להיות ' + m('180°') + ':' + html;
      ctx.caption('משולש ABC: ' + m('50°, 60°, C') + ' · משולש DEF: ' + m('50°, 70°, F') + '.');
      if (!completed) ctx.note('השלם בכל משולש את הזווית החסרה כך שהסכום יהיה 180 מעלות, ואז בדוק אם הזוויות מתאימות.');
    }
    function setVal(k, v) { if (!completed) { val[k] = clamp(Math.round(v), 30, 110); render(); } }
    function check() {
      if (completed) return;
      var c = val.C === goal.C, f = val.F === goal.F;
      if (c && f) {
        completed = true;
        success(ctx, m('180° − 50° − 60° = 70°') + ' ו־' + m('180° − 50° − 70° = 60°') + '. בשני המשולשים הזוויות הן ' + m('50°, 60°, 70°')
          + ', לכן ' + m('∠A = ∠D = 50°') + ', ' + m('∠B = ∠F = 60°') + ', ' + m('∠C = ∠E = 70°') + '. המשולשים דומים לפי ז.ז, והסדר הוא ' + m('△ABC ∼ △DFE') + '.');
      } else {
        ctx.sfx('error');
        ctx.note((c ? 'C נכון. ' : 'סכום הזוויות במשולש ABC כרגע ' + m(String(110 + val.C)) + ' מעלות, צריך 180. ')
          + (f ? 'F נכון.' : 'במשולש DEF הסכום כרגע ' + m(String(120 + val.F)) + ' מעלות, צריך 180: חסר ' + m('50° + 70°') + ' מ־180.'));
      }
    }
    ['C', 'F'].forEach(function (k) {
      wirePicker(ctx, box, 'tr' + k, k === 'C' ? hC : hF, { lo: 30, hi: 110, step: 1, get: function () { return val[k]; }, set: function (v) { setVal(k, v); },
        check: check, project: function (x) { return 30 + (x - 70) * 80 / 262; } });
    });
    checkButton(ctx, 'tsThirdCheck', 'בדוק ונמק', 'בדוק את שתי הזוויות החסרות והצג נימוק', check);
    render();
  }

  /* סצנה 3: בניית הוכחה מכרטיסי נימוק */
  var CARDS = {
    c1: { t: 'נתון: ' + m('∠A = ∠D = 40°') },
    c2: { t: 'נתון: ' + m('∠B = ∠E = 65°') },
    c3: { t: 'לכן ' + m('△ABC ∼ △DEF') + ' (ז.ז)' },
    c4: { t: 'ההתאמה: ' + m('A ↔ D, B ↔ E, C ↔ F') },
    x1: { t: 'כי שני המשולשים נראים דומים' },
    x2: { t: 'כי הצלעות AB ו־DE שוות' }
  };
  var POOL_ORDER = ['c4', 'x1', 'c2', 'x2', 'c3', 'c1'];
  function proofScene(ctx) {
    var proof = [], completed = false;
    var P = tri({ x: 25, y: 155 }, 120, 40, 65), Q = tri({ x: 210, y: 155 }, 170, 40, 65);
    ctx.draw(sceneStyle() + poly('pfOne', P, PAL.ink) + poly('pfTwo', Q, PAL.main)
      + txt('pfA', 25, 177, 'A · 40°', 15) + txt('pfB', 145, 177, 'B · 65°', 15) + txt('pfC', P[2].x, P[2].y - 12, 'C', 15)
      + txt('pfD', 210, 177, 'D · 40°', 15) + txt('pfE', 380, 177, 'E · 65°', 15) + txt('pfF', Q[2].x, Q[2].y - 12, 'F', 15));
    var box = ctx.extra('<div id="pfBox"><b>כרטיסי נימוק</b><div id="pfPool"></div><b>ההוכחה שלך, מלמעלה למטה</b>'
      + '<ol id="pfList" style="padding-inline-start:22px;margin:6px 0"></ol>'
      + '<div style="font-size:13px">לחצו על כרטיס כדי להוסיף אותו. בהוכחה אפשר להזיז עם כפתורי החצים, או להתמקד בשורה עם Tab ולהזיז בחיצים למעלה ולמטה; Delete מסיר. הכפתור בדוק מאשר.</div></div>');
    ctx.register('tsProofBox', box);
    var pool = box.querySelector('#pfPool'), list = box.querySelector('#pfList');
    function render(focusId) {
      pool.innerHTML = '';
      POOL_ORDER.forEach(function (id) {
        if (proof.indexOf(id) >= 0) return;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'tsCard ghost'; b.id = 'pfAdd_' + id;
        b.innerHTML = 'הוסף: ' + CARDS[id].t;
        b.addEventListener('click', function () { if (!completed) { proof.push(id); ctx.sfx('tick'); render('pfRow_' + id); } });
        pool.appendChild(b);
      });
      list.innerHTML = '';
      proof.forEach(function (id, i) {
        var li = document.createElement('li');
        li.className = 'tsRow'; li.id = 'pfRow_' + id; li.tabIndex = 0;
        li.setAttribute('aria-label', 'שלב ' + (i + 1) + ' מתוך ' + proof.length + '. חיצים למעלה ולמטה מזיזים, Delete מסיר');
        li.innerHTML = '<span class="tsText">' + CARDS[id].t + '</span>'
          + '<button type="button" data-a="up" aria-label="הזז למעלה">▲</button>'
          + '<button type="button" data-a="down" aria-label="הזז למטה">▼</button>'
          + '<button type="button" data-a="del" aria-label="הסר מההוכחה">✕</button>';
        function act(a) {
          if (completed) return;
          var j = proof.indexOf(id);
          if (a === 'up' && j > 0) { proof.splice(j, 1); proof.splice(j - 1, 0, id); }
          else if (a === 'down' && j < proof.length - 1) { proof.splice(j, 1); proof.splice(j + 1, 0, id); }
          else if (a === 'del') { proof.splice(j, 1); render('pfAdd_' + id); return; }
          render('pfRow_' + id);
        }
        li.addEventListener('keydown', function (e) {
          if (e.target !== li) return;
          if (e.key === 'ArrowUp') { e.preventDefault(); act('up'); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); act('down'); }
          else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); act('del'); }
        });
        Array.prototype.forEach.call(li.querySelectorAll('button'), function (b) {
          b.addEventListener('click', function () { act(b.getAttribute('data-a')); });
        });
        list.appendChild(li);
      });
      var f = focusId && box.querySelector('#' + focusId);
      if (!f && focusId) f = pool.querySelector('button') || list.querySelector('li');
      if (f && f.focus) f.focus();
      if (!completed) ctx.note(proof.length ? 'בהוכחה ' + proof.length + ' כרטיסים. סדר: נתונים, מסקנה, התאמה.' : 'בחר כרטיסים לפי הסדר: נתון, נימוק, מסקנה וסדר הקודקודים.');
    }
    function check() {
      if (completed) return;
      var bad = null;
      if (proof.indexOf('x1') >= 0) bad = 'כרטיס "נראים דומים" אינו נימוק. מראה השרטוט אינו הוכחה; משתמשים רק בנתונים ובמשפט ז.ז.';
      else if (proof.indexOf('x2') >= 0) bad = 'שוויון צלעות אינו נתון, ודמיון אינו דורש צלעות שוות. זה ערבוב עם חפיפה; הסר את הכרטיס.';
      else if (proof.length < 4) bad = 'ההוכחה עדיין חסרה. צריך ארבעה כרטיסים: שני נתונים של זוויות שוות, מסקנת דמיון והתאמת הקודקודים.';
      else if (proof[0] === 'c3' || proof[1] === 'c3' || proof[0] === 'c4' || proof[1] === 'c4') bad = 'מסקנה אינה יכולה לבוא לפני שני הנתונים. קודם מציגים שני זוגות זוויות שוות, ורק אחר כך כותבים לכן.';
      else if (proof[2] === 'c4') bad = 'סדר הקודקודים נקבע אחרי המסקנה: קודם לכן ' + 'דמיון לפי ז.ז, ואחר כך ההתאמה.';
      else {
        completed = true; ctx.el('pfC').textContent = 'C · 75°'; ctx.el('pfF').textContent = 'F · 75°';
        render();
        success(ctx, 'הוכחה מלאה: שני נתונים, לכן דמיון לפי ז.ז, ובסוף ההתאמה. הזווית השלישית ' + m('180° − 40° − 65° = 75°') + ' בשני המשולשים נגזרת ואינה נדרשת כנתון.');
        return;
      }
      ctx.sfx('error'); ctx.note(bad);
    }
    checkButton(ctx, 'tsProofCheck', 'בדוק הוכחה', 'בדוק את סדר ההוכחה', check);
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'הוכחת דמיון משולשים עם אליהו',
      sub: 'שני זוגות זוויות שוות מספיקים. לומדים להתאים, לגזור זווית ולנסח הוכחה.',
      tip: 'שלום, אני אליהו. כדי להוכיח דמיון נותנים נתון, נימוק, מסקנה, ורושמים את הקודקודים בסדר ההתאמה.',
      emoji: '△', eq: m('△ABC ∼ △DEF'),
      note: 'דוגמה: ' + m('∠A = ∠D = 40°') + ' ו־' + m('∠B = ∠E = 65°') + ', לכן דומים לפי ז.ז, ' + m('A ↔ D, B ↔ E, C ↔ F') + '. גם ' + m('∠C = ∠F = 180° − 40° − 65° = 75°') + '.',
      cue: 'נתחיל בהתאמת זוויות', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מתאימים זווית לזווית',
      sub: 'שני משולשים בכיוונים שונים. גרור את הידיות, השתמש בכפתורי + ו־− או בחיצי המקלדת, ובדוק עם Enter, Space או הכפתור.',
      tip: 'אל תתאים לפי ימין ושמאל. זווית 35 מתאימה לזווית 35, וזווית 65 לזווית 65.',
      aspect: [402, 380], alt: 'שני משולשים בכיוונים שונים: A ו־E בזווית 35 מעלות, B ו־D בזווית 65 מעלות. שתי ידיות נגישות בוחרות את הקודקוד המתאים לכל זווית.',
      cue: 'התאם את A ואת B לזוויות שוות ובדוק', cueDone: 'שני זוגות שווים: ז.ז. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'tsPairControls', text: 'בחר את הקודקוד שבו הזווית שווה לזווית של A, ואז של B. אחר כך לחץ על בדוק ונמק.' }, setup: pairScene
    },
    {
      mode: 'quiz', tA: 'איזו טענת דמיון נכונה?',
      sub: 'נתון ' + m('∠A = ∠D = 35°') + ' ו־' + m('∠B = ∠E = 65°') + ' בשני משולשים. בחר טענה נכונה.',
      tip: 'האות הראשונה מתאימה לראשונה, השנייה לשנייה והשלישית לשלישית. הנתונים הם הזוויות.',
      btn: 'המשך ←', win: 'נכון. שני זוגות זוויות שוות נותנים ז.ז, ו־A עם D, B עם E, C עם F.',
      wrongSay: 'בדוק בכל טענה אילו קודקודים מתאימים זה לזה, והשווה זוויות.',
      opts: [
        { t: m('△ABC ∼ △EDF'), f: 'בסדר הזה B מתאים ל־D, כלומר 65 מעלות מול 35 מעלות. הסדר אינו לפי זוויות שוות.' },
        { t: m('△ABC ∼ △DEF'), c: true, f: 'נכון: A=D בזווית 35 ו־B=E בזווית 65. שני זוגות שווים נותנים דמיון לפי ז.ז, והסדר ' + m('A ↔ D, B ↔ E, C ↔ F') + '.' },
        { t: m('△ABC ∼ △FED'), f: 'כאן A מתאים ל־F, אבל F אינה 35 מעלות. הזווית ב־F נגזרת: ' + m('180° − 35° − 65° = 80°') + ', שונה מ־35.' },
        { t: m('△ABC ≅ △DEF'), f: 'דמיון אינו חפיפה. חפיפה דורשת שוויון צלעות, ואין נתון על צלעות. הזוויות מוכיחות דמיון בלבד.' }
      ],
      hints: ['מצא לכל זווית נתונה את הזווית השווה לה בשני המשולשים.', 'A שווה ל־D ו־B שווה ל־E, ולכן C מתאימה ל־F.']
    },
    {
      mode: 'scene', tA: 'גוזרים את הזווית השלישית',
      sub: 'בכל משולש חסרה זווית אחת. הזז את הידיות בגרירה, בכפתורי + ו־− או בחיצים, ובדוק עם Enter, Space או הכפתור.',
      tip: 'סכום זוויות משולש הוא 180 מעלות. חסר משני הנתונים את הסכום, ואז השווה זוגות מתאימים.',
      aspect: [402, 330], alt: 'שני משולשים: ABC עם זוויות 50 ו־60, ו־DEF עם זוויות 50 ו־70. שתי ידיות נגישות משלימות את הזווית החסרה בכל משולש.',
      cue: 'השלם את שתי הזוויות החסרות ובדוק', cueDone: 'בשניהם 50, 60, 70. הם דומים ←', btn: 'המשך ←',
      nudge: { target: 'tsThirdControls', text: 'חסר מ־180 את שתי הזוויות הנתונות בכל משולש, ואז לחץ על בדוק ונמק.' }, setup: thirdScene
    },
    {
      mode: 'quiz', tA: 'האם המשולשים דומים?',
      sub: 'במשולש ABC נתון ' + m('∠A = 50°, ∠B = 60°') + '. במשולש DEF נתון ' + m('∠D = 50°, ∠E = 70°') + '. האם הם דומים?',
      tip: 'גזור את הזווית השלישית בכל משולש, ואז בדוק אם יש שני זוגות זוויות שוות.',
      btn: 'המשך ←', win: 'נכון. בשניהם 50, 60, 70, ולכן יש שני זוגות שווים ואפשר להוכיח ז.ז.',
      wrongSay: 'אל תסתפק בנתון. גזור את הזווית השלישית ורק אז השווה.',
      opts: [
        { t: 'לא, כי ' + m('60° ≠ 70°'), f: 'השווית זוגות לא מתאימים. 60 מול 70 אינם זוג; הזווית השלישית ב־DEF היא 60 והשלישית ב־ABC היא 70.' },
        { t: 'כן, השלישיות הן ' + m('70°') + ' ו־' + m('60°'), c: true, f: 'נכון: ' + m('180° − 50° − 60° = 70°') + ' ו־' + m('180° − 50° − 70° = 60°') + '. בשניהם 50, 60, 70, לכן דומים לפי ז.ז.' },
        { t: 'לא, חסרה זווית שלישית', f: 'את הזווית השלישית אפשר לגזור מסכום 180 מעלות. אין צורך שתהיה נתונה.' },
        { t: 'כן, כי בשניהם יש ' + m('50°'), f: 'זווית אחת שווה אינה מספיקה. צריך שני זוגות זוויות שוות, ולכן קודם גוזרים את השלישית.' }
      ],
      hints: ['חשב ' + m('180° − 50° − 60°') + ' ו־' + m('180° − 50° − 70°') + '.', 'אחרי הגזירה בשני המשולשים יש 50, 60, 70.']
    },
    {
      mode: 'scene', tA: 'בונים הוכחה',
      sub: 'סדר את כרטיסי הנימוק. לחץ כדי להוסיף, העבר בכפתורי החצים או בחיצי המקלדת על שורה, ובדוק עם הכפתור.',
      tip: 'נתון, נתון, מסקנה, התאמה. כרטיס שמסתמך על מראה אינו נימוק, ושוויון צלעות אינו נתון.',
      aspect: [402, 190], alt: 'שני משולשים דומים בגדלים שונים: ABC קטן ו־DEF גדול, ושניהם עם זוויות 40 ו־65. מתחת נבנית הוכחה מכרטיסים.',
      cue: 'בנה הוכחה מארבעה כרטיסים ובדוק', cueDone: 'ההוכחה מלאה ובסדר נכון ←', btn: 'המשך ←',
      nudge: { target: 'tsProofBox', text: 'הוסף שני נתונים, אחר כך מסקנה ובסוף התאמה, והסר כרטיסים שאינם נימוק.' }, setup: proofScene
    },
    {
      mode: 'quiz', tA: 'איך מתאימים בגזירת זווית?',
      sub: 'ב־ABC נתון ' + m('∠A = 50°, ∠B = 60°') + '. ב־DEF נתון ' + m('∠D = 50°, ∠F = 70°') + '. מה ההתאמה?',
      tip: 'גזור את E מסכום 180, ואז התאם כל זווית לזווית שווה.',
      btn: 'המשך ←', win: 'נכון. E=60 ו־C=70, ולכן ABC דומה ל־DEF בסדר הזה.',
      wrongSay: 'גזור קודם את הזווית שלא נתונה, ורק אחר כך בחר סדר.',
      opts: [
        { t: m('△ABC ∼ △DFE'), f: 'כאן B מתאים ל־F, כלומר 60 מול 70 מעלות. הזוויות אינן שוות, לכן הסדר שגוי.' },
        { t: 'אינם דומים כי ' + m('∠B ≠ ∠F'), f: 'השווית זוג לא מתאים. B ו־F אינן בהכרח מתאימות; צריך לגזור את E ולהשוות B עם E.' },
        { t: m('△ABC ∼ △DEF'), c: true, f: 'נכון: ' + m('∠E = 180° − 50° − 70° = 60°') + ' ו־' + m('∠C = 180° − 50° − 60° = 70° = ∠F') + '. לכן ' + m('A ↔ D, B ↔ E, C ↔ F') + ', דמיון לפי ז.ז.' },
        { t: 'אי אפשר לדעת, כי E לא נתונה', f: 'את E גוזרים מסכום זוויות המשולש: ' + m('180° − 50° − 70° = 60°') + '. אז יש שני זוגות שווים.' }
      ],
      hints: ['חשב את ∠E: ' + m('180° − 50° − 70°') + '.', 'אחרי שמצאת ' + m('∠E = 60°') + ' התאם את B ל־E, ואת C ל־F.']
    },
    {
      mode: 'quiz', tA: 'האם הנתונים מספיקים?',
      sub: 'נתון רק ' + m('∠A = ∠D = 40°') + ', והשרטוט נראה כמו שני משולשים דומים. מה אפשר להסיק?',
      tip: 'שאל כמה זוגות זוויות שוות נתונים, ולא איך השרטוט נראה.',
      btn: 'המשך ←', win: 'נכון. זוג אחד אינו מספיק, ואי אפשר גם להפריך. צריך נתון נוסף.',
      wrongSay: 'ספור זוגות זוויות שוות מתוך הנתונים בלבד.',
      opts: [
        { t: 'דומים, כי הם נראים דומים', f: 'מראה השרטוט אינו הוכחה. השרטוט יכול להטעות; רק נתונים ונימוק מצדיקים דמיון.' },
        { t: 'דומים, כי יש זווית אחת שווה', f: 'צריך שני זוגות זוויות שוות. זווית אחת שווה מתקיימת גם במשולשים שאינם דומים.' },
        { t: 'אינם דומים', f: 'גם אי אפשר להפריך. עם נתון נוסף, למשל ' + m('∠B = ∠E') + ', היו דומים. הנתונים פשוט אינם מספיקים.' },
        { t: 'אי אפשר לקבוע דמיון', c: true, f: 'נכון: נתון זוג אחד בלבד. ז.ז דורש שני זוגות, ואין נתון מפריך, ולכן אי אפשר להכריע.' }
      ],
      hints: ['כמה זוגות זוויות שוות נתונים כאן?', 'ז.ז דורש שני זוגות. עם זוג אחד אי אפשר להוכיח ואי אפשר להפריך.']
    },
    {
      mode: 'quiz', tA: 'בונוס: זווית קודקודית',
      sub: 'הקטעים AC ו־BD נחתכים בנקודה O. נתון ' + m('∠OAB = ∠OCD = 50°') + '. מה מסיקים?',
      tip: 'הזווית ב־O משותפת לשני המשולשים כזוויות קודקודיות. כך מקבלים זוג שני בלי שהוא נתון.',
      btn: 'לסיכום ←', win: 'נכון. זוג אחד נתון והשני נגזר מזוויות קודקודיות.',
      wrongSay: 'חפש זוג שני שלא נתון אבל נובע מהשרטוט, וכתוב את הסדר לפי הזוויות.',
      opts: [
        { t: m('△OAB ∼ △ODC'), f: 'בסדר הזה A מתאים ל־D, אבל הנתון הוא ' + m('∠OAB = ∠OCD') + '. A מתאים ל־C.' },
        { t: 'אי אפשר לדעת, כי נתון זוג אחד', f: 'הזווית ב־O קודקודית: ' + m('∠AOB = ∠COD') + '. זה זוג שני, ללא נתון נוסף.' },
        { t: m('△OAB ∼ △OCD'), c: true, f: 'נכון: ' + m('∠OAB = ∠OCD') + ' נתון, ו־' + m('∠AOB = ∠COD') + ' כזוויות קודקודיות. לפי ז.ז, ' + m('O ↔ O, A ↔ C, B ↔ D') + '.' },
        { t: 'דומים, כי נראים דומים', f: 'מראה אינו נימוק. כאן דמיון כן קיים, אבל מוכיחים אותו בעזרת הזוויות.' }
      ],
      hints: ['איזו זווית משותפת לשני המשולשים בנקודה O?', 'כתוב את הסדר: A עם C, B עם D, O עם O.']
    },
    {
      mode: 'finish', tA: 'הוכחת דמיון בארבעה חלקים',
      sub: 'נתון, נימוק, מסקנה וסדר קודקודים: כך כותבים הוכחה.',
      tip: 'כל הכבוד. שני זוגות זוויות שוות מספיקים, והשלישית נגזרת מסכום 180.',
      cue: 'אפשר לחזור למשחק או לתרגל בנושא', btn: 'שחק שוב ↻',
      finalLead: 'כדי להוכיח דמיון בשני משולשים:',
      formula: m('∠A = ∠D') + ' · ' + m('∠B = ∠E') + ' ⇒ ' + m('△ABC ∼ △DEF') + ' (ז.ז) · ' + m('∠C = 180° − ∠A − ∠B')
        + ' · כותבים את הקודקודים בסדר ההתאמה.'
    }
  ];
  window.NoamGame.boot({
    slug: 'triangle-similarity-proof-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'התאמת זוויות ז.ז וסדר קודקודים', math: '△ABC ∼ △DEF' },
      { step: 4, name: 'גזירת זווית שלישית וזיהוי דמיון', math: '180° − 50° − 60° = 70°' },
      { step: 6, name: 'התאמה אחרי גזירת זווית', math: '∠E = 180° − 50° − 70° = 60°' },
      { step: 7, name: 'זיהוי חוסר מספיק נתונים', math: '1 < 2' },
      { step: 8, name: 'זווית קודקודית כזוג שני', math: '∠AOB = ∠COD' }
    ]
  });
}());
