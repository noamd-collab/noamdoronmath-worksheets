/**
 * התיכון במשולש, כיתה ח׳: תיכון מחבר קודקוד לאמצע הצלע שמולו.
 * חצי צלע, שטחים שווים, תיכון מול גובה ותחום אורך מאי־שוויון המשולש.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 300;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = '#f59e0b', GOOD = '#1d7a46', BAD = '#b91c1c', WARM_SOFT = '#fdf0d8', GOOD_SOFT = '#e9f9ef';
  var BTN44 = 'min-width:44px;min-height:44px';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function txt(x, y, text, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 15)
      + '" font-weight="700" fill="' + (colour || INK) + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function ln(x1, y1, x2, y2, colour, w, dash) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + colour + '" stroke-width="' + (w || 3)
      + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }
  function tick(x, y, colour) { return ln(x, y - 9, x, y + 9, colour, 4); }
  function dot(x, y, colour, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 5) + '" fill="' + colour + '"/>'; }
  function handleMarkup(id, label, min, max, now, valuetext, x, y, cursor) {
    return '<style>#' + id + ':focus-visible{outline:none}#' + id + ':focus-visible .handleDot{stroke:' + WARM + ';stroke-width:6}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min + '" aria-valuemax="' + max
      + '" aria-valuenow="' + now + '" aria-valuetext="' + valuetext + '" style="cursor:' + (cursor || 'ew-resize') + '" transform="translate(' + x + ' ' + y + ')">'
      + '<circle cx="0" cy="0" r="30" fill="transparent"/><circle class="handleDot" cx="0" cy="0" r="10" fill="' + WARM + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function stepperMarkup(name, minusLabel, plusLabel, start) {
    return '<div class="stepper" dir="ltr"><div class="unit" dir="ltr"><b>' + name + '</b>'
      + '<button type="button" data-step="-1" aria-label="' + minusLabel + '" style="' + BTN44 + '">−</button>'
      + '<bdi class="var math" data-val aria-live="polite" style="min-width:36px">' + start + '</bdi>'
      + '<button type="button" data-step="1" aria-label="' + plusLabel + '" style="' + BTN44 + '">+</button></div></div>';
  }
  /* מקשי חצים, Home, End ו־Enter או רווח על ידית */
  function bindKeys(handle, get, set, min, max, enter) {
    handle.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowUp') set(get() + 1);
      else if (k === 'ArrowLeft' || k === 'ArrowDown') set(get() - 1);
      else if (k === 'Home') set(min);
      else if (k === 'End') set(max);
      else if ((k === 'Enter' || k === ' ') && enter) enter();
      else return;
      e.preventDefault();
    });
  }
  function bindSteppers(box, get, set) {
    box.querySelectorAll('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () { set(get() + Number(b.getAttribute('data-step'))); });
    });
  }

  /* סצנה 1: מוצאים את אמצע BC */
  function midpointScene(ctx) {
    var Bp = { x: 30, y: 250 }, Cp = { x: 366, y: 250 }, Ap = { x: 150, y: 80 }, U = 24;
    var d = 4, solved = false, handle, box;
    ctx.draw('<polygon points="150,80 30,250 366,250" fill="' + SOFT + '" fill-opacity=".6" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<g id="dyn"></g>' + txt(150, 64, 'A', 17) + txt(18, 272, 'B', 17) + txt(378, 272, 'C', 17)
      + handleMarkup('dHandle', 'הנקודה D על הצלע BC; חיצים, Home ו־End מזיזים, Enter בודק', 0, 14, 4, 'D במקום 4 מתוך 14', 126, 250));
    handle = ctx.el('dHandle');
    box = ctx.extra(stepperMarkup('D', 'הזז את D צעד אחד לכיוון B', 'הזז את D צעד אחד לכיוון C', 4)
      + '<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>BD</b><span class="math" data-bd>4</span></div><div><b>DC</b><span class="math" data-dc>10</span></div></div>');
    function render() {
      var x = Bp.x + d * U, eq = d === 7;
      ctx.el('dyn').innerHTML = ln(Bp.x, Bp.y, x, 250, eq ? GOOD : WARM, 6) + ln(x, 250, Cp.x, 250, eq ? GOOD : MAIN, 6)
        + ln(Ap.x, Ap.y, x, 250, MAIN, 3.5, '8 5') + dot(Ap.x, Ap.y, INK) + dot(Bp.x, Bp.y, INK) + dot(Cp.x, Cp.y, INK)
        + txt(x, 233, 'D', 16, MAIN)
        + txt((Bp.x + x) / 2, 288, 'BD = ' + d, 14, eq ? GOOD : WARM) + txt((x + Cp.x) / 2, 288, 'DC = ' + (14 - d), 14, eq ? GOOD : MAIN)
        + (eq ? tick((Bp.x + x) / 2, 250, GOOD) + tick((x + Cp.x) / 2, 250, GOOD) : '');
      handle.setAttribute('transform', 'translate(' + x + ' 250)');
      handle.setAttribute('aria-valuenow', String(d));
      handle.setAttribute('aria-valuetext', 'D במקום ' + d + ' מתוך 14');
      box.querySelector('[data-val]').textContent = String(d);
      box.querySelector('[data-bd]').textContent = String(d);
      box.querySelector('[data-dc]').textContent = String(14 - d);
      ctx.caption(m('BD = ' + d + ', DC = ' + (14 - d)));
      if (eq) ctx.note('שני הקטעים שווים וסומנו באותו סימן. לחץ "בדוק" או Enter כדי לאשר.', 'good');
      else ctx.note('שני החלקים לא שווים: ' + m('BD = ' + d) + ' ו־' + m('DC = ' + (14 - d)) + '. הזז את D בכפתורים, בחיצים או בגרירה.');
    }
    function setD(v) { d = clamp(Math.round(v), 0, 14); ctx.sfx('tick'); render(); }
    function check() {
      if (d !== 7) { ctx.sfx('error'); ctx.note('עוד לא. ' + m('BD = ' + d) + ' ו־' + m('DC = ' + (14 - d)) + ' אינם שווים. אמצע הוא חצי מ־' + m('14') + '.'); return; }
      ctx.note('נכון: ' + m('BD = DC = 14 ÷ 2 = 7') + '. D אמצע BC, ולכן AD תיכון.', 'good');
      if (!solved) { solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
    }
    bindKeys(handle, function () { return d; }, setD, 0, 14, check);
    bindSteppers(box, function () { return d; }, setD);
    ctx.drag(handle, { move: function (x) { d = clamp(Math.round((x - Bp.x) / U), 0, 14); render(); } });
    ctx.button('בדוק', check, { id: 'midCheck', target: 'midCheck' });
    ctx.register('midControls', box);
    render();
  }

  /* סצנה 2: תיכון מול גובה וחוצה זווית */
  function kindScene(ctx) {
    var sel = '', marks = false, solved = false, btns = {};
    var Ap = { x: 120, y: 50 }, Bp = { x: 40, y: 250 }, Cp = { x: 360, y: 250 };
    var X = { median: 200, altitude: 120, bisector: 170.6 };
    var NAMES = { median: 'תיכון', altitude: 'גובה', bisector: 'חוצה זווית' };
    ctx.draw('<polygon points="120,50 40,250 360,250" fill="' + SOFT + '" fill-opacity=".6" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/><g id="dyn"></g>'
      + txt(120, 36, 'A', 17) + txt(28, 272, 'B', 17) + txt(372, 272, 'C', 17));
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>הנתון</b><span class="math">AB ≠ AC</span></div><div><b>הסימון</b><span class="math" data-mk>כבוי</span></div></div>');
    function render() {
      var s = '', key;
      for (key in X) {
        var on = sel === key;
        s += ln(Ap.x, Ap.y, X[key], 250, on ? WARM : LINE, on ? 6 : 3, on ? '' : '7 5') + dot(X[key], 250, on ? WARM : MAIN, 5);
      }
      s += txt(X.altitude - 12, 270, 'H', 14, MAIN) + txt(X.bisector, 270, 'E', 14, MAIN) + txt(X.median + 12, 270, 'D', 14, MAIN);
      if (marks) s += tick((Bp.x + X.median) / 2, 250, GOOD) + tick((X.median + Cp.x) / 2, 250, GOOD)
        + txt((Bp.x + X.median) / 2, 292, 'BD', 13, GOOD) + txt((X.median + Cp.x) / 2, 292, 'DC', 13, GOOD);
      ctx.el('dyn').innerHTML = s;
      box.querySelector('[data-mk]').textContent = marks ? 'BD = DC' : 'כבוי';
      Object.keys(btns).forEach(function (k) { btns[k].setAttribute('aria-pressed', String(sel === k)); btns[k].style.outline = sel === k ? '3px solid ' + WARM : ''; });
      ctx.caption(sel ? 'נבחר: ' + NAMES[sel] : 'בחר קטע מ־A אל BC');
    }
    function pick(k) { sel = k; ctx.sfx('click'); render(); }
    ctx.button('הצג סימון ' + 'BD = DC', function () { marks = !marks; ctx.sfx('click'); render(); }, { ghost: true, id: 'markBtn' });
    Object.keys(NAMES).forEach(function (k) {
      btns[k] = ctx.button('קטע ' + NAMES[k], function () { pick(k); }, { ghost: true, id: 'pick_' + k, target: k === 'median' ? 'kindPick' : undefined });
    });
    ctx.button('אשר בחירה', function () {
      if (!sel) { ctx.sfx('error'); ctx.note('בחר קודם אחד משלושת הקטעים ואז אשר.'); return; }
      if (sel === 'median') {
        ctx.note('נכון: ' + m('BD = DC') + ', לכן D אמצע BC והקטע AD הוא תיכון. אין כאן זווית ישרה ואין שתי זוויות שוות.', 'good');
        if (!solved) { solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else if (sel === 'altitude') {
        ctx.sfx('error'); ctx.note('זה גובה: הוא יוצר זווית ישרה עם BC, אבל נקודת המפגש H אינה אמצע, ולכן ' + m('BH ≠ HC') + '.');
      } else {
        ctx.sfx('error'); ctx.note('זה חוצה זווית: הוא מחלק את זווית A לשתי זוויות שוות, אך E אינה אמצע BC, ולכן ' + m('BE ≠ EC') + '.');
      }
    }, { id: 'kindConfirm' });
    ctx.register('kindPick', box);
    ctx.note('הפעל את הסימון, בחר את הקטע שבו ' + m('BD = DC') + ' ולחץ "אשר בחירה". עובד גם עם Tab ו־Enter.');
    render();
  }

  /* סצנה 3: שני משולשים, אותו שטח */
  function areaScene(ctx) {
    var Bp = { x: 40, y: 250 }, Cp = { x: 360, y: 250 }, Ap = { x: 130, y: 70 }, U = 32;
    var d = 3, atFive = false, solved = false, handle, box, reasonBtns = [];
    ctx.draw('<g id="dyn"></g>' + txt(130, 54, 'A', 17) + txt(28, 272, 'B', 17) + txt(372, 272, 'C', 17)
      + handleMarkup('aHandle', 'הנקודה D על BC; חיצים, Home ו־End מזיזים, Enter בודק', 0, 10, 3, 'D במקום 3 מתוך 10', 136, 250));
    handle = ctx.el('aHandle');
    box = ctx.extra(stepperMarkup('D', 'הזז את D צעד אחד לכיוון B', 'הזז את D צעד אחד לכיוון C', 3)
      + '<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>S(ABD)</b><span class="math" data-s1></span></div><div><b>S(ADC)</b><span class="math" data-s2></span></div></div>');
    function render() {
      var x = Bp.x + d * U, eq = d === 5;
      ctx.el('dyn').innerHTML = '<polygon points="130,70 40,250 ' + x + ',250" fill="' + (eq ? '#cfeedb' : WARM_SOFT) + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<polygon points="130,70 ' + x + ',250 360,250" fill="' + (eq ? '#cfeedb' : SOFT) + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>'
        + ln(130, 70, 130, 250, LINE, 2.5, '4 4') + txt(118, 165, 'h = 6', 13, MAIN, 'end') + dot(Ap.x, Ap.y, INK) + txt(x, 233, 'D', 16, MAIN)
        + txt((Bp.x + x) / 2, 290, 'BD = ' + d, 13, eq ? GOOD : WARM) + txt((x + Cp.x) / 2, 290, 'DC = ' + (10 - d), 13, eq ? GOOD : MAIN)
        + (eq ? tick((Bp.x + x) / 2, 250, GOOD) + tick((x + Cp.x) / 2, 250, GOOD) : '');
      handle.setAttribute('transform', 'translate(' + x + ' 250)');
      handle.setAttribute('aria-valuenow', String(d));
      handle.setAttribute('aria-valuetext', 'D במקום ' + d + ' מתוך 10');
      box.querySelector('[data-val]').textContent = String(d);
      box.querySelector('[data-s1]').textContent = d + ' × 6 ÷ 2 = ' + (d * 3);
      box.querySelector('[data-s2]').textContent = (10 - d) + ' × 6 ÷ 2 = ' + ((10 - d) * 3);
      ctx.caption(m('S(ABD) = ' + (d * 3) + ' ; S(ADC) = ' + ((10 - d) * 3)));
      if (!atFive) ctx.note(d === 5 ? 'השטחים שווים. לחץ "בדוק" או Enter ואז בחר נימוק.' : 'השטחים שונים: ' + m((d * 3) + ' ≠ ' + ((10 - d) * 3)) + '. הזז את D בכפתורים, בחיצים או בגרירה.');
    }
    function setD(v) { if (atFive) return; d = clamp(Math.round(v), 0, 10); ctx.sfx('tick'); render(); }
    function check() {
      if (atFive) return;
      if (d !== 5) { ctx.sfx('error'); ctx.note('עוד לא. כשהבסיסים ' + m('BD = ' + d) + ' ו־' + m('DC = ' + (10 - d)) + ' שונים, השטחים שונים.'); return; }
      atFive = true; ctx.sfx('correct');
      reasonBtns.forEach(function (b) { b.disabled = false; });
      ctx.note('נכון: ' + m('BD = DC = 5') + ' ושני השטחים ' + m('15') + ' סמ״ר. עכשיו בחר את הנימוק.', 'good');
    }
    bindKeys(handle, function () { return d; }, setD, 0, 10, check);
    bindSteppers(box, function () { return d; }, setD);
    ctx.drag(handle, { move: function (x) { if (!atFive) { d = clamp(Math.round((x - Bp.x) / U), 0, 10); render(); } } });
    ctx.button('בדוק', check, { id: 'areaCheck' });
    function reason(label, id, good, msg) {
      var b = ctx.button(label, function () {
        if (!atFive) return;
        if (good) {
          ctx.note('נכון: בסיסים שווים וגובה משותף ' + m('6') + ' נותנים שטחים שווים: ' + m('5 × 6 ÷ 2 = 15') + '.', 'good');
          if (!solved) { solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
        } else { ctx.sfx('error'); ctx.note(msg); }
      }, { ghost: true, id: id });
      b.disabled = true; b.style.minHeight = '44px'; reasonBtns.push(b);
    }
    reason('בסיסים שווים וגובה משותף', 'reasonOk', true, '');
    reason('שני המשולשים חופפים', 'reasonCong', false, 'השטחים שווים, אבל המשולשים אינם חופפים: הצלעות AB ו־AC שונות. שוויון שטחים אינו חפיפה.');
    reason('להיקפים אותו אורך', 'reasonPer', false, 'ההיקפים אינם שווים בדרך כלל, כי AB ו־AC שונות. השטחים שווים, ההיקפים לא.');
    ctx.register('areaControls', box);
    render();
  }

  /* סצנה 4: תחום אורך התיכון */
  function rangeScene(ctx) {
    var len = 8, tested = { 4: false, 12: false }, solved = false, handle, box;
    var Dx = 201, Dy = 262, U = 16;
    ctx.draw('<g id="dyn"></g>' + txt(41, 284, 'B', 16) + txt(361, 284, 'C', 16) + txt(201, 284, 'D', 16, MAIN)
      + handleMarkup('lHandle', 'אורך AD; חיצים, Home ו־End משנים, Enter בודק', 1, 14, 8, 'AD באורך 8', Dx, Dy - 8 * U, 'ns-resize'));
    handle = ctx.el('lHandle');
    box = ctx.extra(stepperMarkup('AD', 'הקטן את AD ביחידה אחת', 'הגדל את AD ביחידה אחת', 8)
      + '<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>ABD: 9, 5, AD</b><span data-abd></span></div><div><b>ADC: 7, 5, AD</b><span data-adc></span></div></div>');
    function ok1() { return len > 4 && len < 14; }
    function ok2() { return len > 2 && len < 12; }
    function render() {
      var y = Dy - len * U;
      ctx.el('dyn').innerHTML = ln(41, Dy, 361, Dy, INK, 3) + ln(41, Dy, Dx, y, ok1() ? GOOD : BAD, 3, '8 5') + ln(361, Dy, Dx, y, ok2() ? GOOD : BAD, 3, '8 5')
        + ln(Dx, Dy, Dx, y, MAIN, 5) + tick(121, Dy, GOOD) + tick(281, Dy, GOOD) + txt(Dx + 24, (Dy + y) / 2, 'AD = ' + len, 14, MAIN, 'start')
        + txt(110, (Dy + y) / 2 - 8, '9', 13, INK) + txt(300, (Dy + y) / 2 - 8, '7', 13, INK) + txt(201, y - 14, 'A', 16)
        + txt(121, Dy + 18, '5', 12, GOOD) + txt(281, Dy + 18, '5', 12, GOOD);
      handle.setAttribute('transform', 'translate(' + Dx + ' ' + y + ')');
      handle.setAttribute('aria-valuenow', String(len));
      handle.setAttribute('aria-valuetext', 'AD באורך ' + len);
      box.querySelector('[data-val]').textContent = String(len);
      box.querySelector('[data-abd]').textContent = ok1() ? 'נסגר' : 'לא נסגר';
      box.querySelector('[data-adc]').textContent = ok2() ? 'נסגר' : 'לא נסגר';
      ctx.caption(m('4 < AD < 12'));
    }
    function setL(v) { len = clamp(Math.round(v), 1, 14); ctx.sfx('tick'); render(); }
    function check() {
      if (len === 4 || len === 12) {
        tested[len] = true; ctx.sfx('error');
        ctx.note(len === 4 ? 'ב־ABD: ' + m('5 + 4 = 9') + ', שוויון, כלומר קו ישר ולא משולש.' : 'ב־ADC: ' + m('7 + 5 = 12') + ', שוויון, כלומר קו ישר ולא משולש.');
        if (tested[4] && tested[12]) ctx.note('בדקת את 4 ואת 12 וגם הם לא משולש. עכשיו בדוק אורך בתוך התחום, למשל 6.', 'good');
      } else if (len === 6) {
        if (!(tested[4] && tested[12])) { ctx.note('נסגר בשני המשולשים. לפני כן בדוק גם את 4 ואת 12 כדי לראות את הגבולות.'); return; }
        ctx.note(m('4 < 6 < 12') + ': בשני המשולשים כל סכום של שתי צלעות גדול מהשלישית. זה תנאי הכרחי, לא האורך המדויק של התיכון.', 'good');
        if (!solved) { solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else if (ok1() && ok2()) { ctx.note('האורך ' + m(String(len)) + ' נסגר בשני המשולשים. לצורך המשימה בדוק 4, 12 ואחר כך 6.'); }
      else { ctx.sfx('error'); ctx.note(!ok1() ? 'ב־ABD האורך ' + m(String(len)) + ' אינו מקיים ' + m('4 < AD < 14') + '.' : 'ב־ADC האורך ' + m(String(len)) + ' אינו מקיים ' + m('2 < AD < 12') + '.'); }
    }
    bindKeys(handle, function () { return len; }, setL, 1, 14, check);
    bindSteppers(box, function () { return len; }, setL);
    ctx.drag(handle, { move: function (x, y) { len = clamp(Math.round((Dy - y) / U), 1, 14); render(); } });
    ctx.button('בדוק', check, { id: 'lenCheck' });
    ctx.register('lenControls', box);
    ctx.note('בדוק את 4 ואת 12, ואחר כך את 6. הידית זזה בגרירה, בכפתורי − ו־+ ובחיצי המקלדת; Enter בודק.');
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'התיכון במשולש', sub: 'תיכון מחבר קודקוד לאמצע הצלע שמולו, ולכן מחלק אותה לשני חלקים שווים.',
      tip: 'שלום, אני אליהו. תיכון הולך מקודקוד אל האמצע של הצלע שמולו.',
      emoji: '📏', eq: m('BD = DC = BC ÷ 2'),
      note: 'דוגמה: ' + m('BC = 14') + ' ס״מ ו־D אמצע, לכן ' + m('BD = DC = 14 ÷ 2 = 7') + ' ס״מ. בכל סצנה אפשר לפעול בגרירה, בכפתורי המסך או במקלדת.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מוצאים את האמצע',
      sub: 'הזז את D על BC בגרירה, בכפתורי − ו־+ או בחיצי המקלדת (Home ו־End לקצוות), ולחץ "בדוק".',
      tip: 'באמצע שני החלקים שווים. חשב חצי מ־' + m('14') + ' וקבע את D שם.',
      cue: 'קבע D באמצע BC ולחץ "בדוק"', cueDone: 'D באמצע. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש ABC ונקודה D שאפשר להזיז על הצלע BC שאורכה 14; מוצגים אורכי BD ו־DC',
      nudge: { target: 'midControls', text: 'השתמש בכפתורי − ו־+ או בחיצי המקלדת עד ש־BD ו־DC שווים.' }, setup: midpointScene
    },
    {
      mode: 'quiz', tA: 'מאורך חלק לאורך הצלע', sub: 'AD תיכון ל־BC ו־' + m('BD = 4') + ' ס״מ. מה אורך BC?',
      tip: 'D אמצע BC, לכן BD הוא רק חצי מהצלע. מה צריך לעשות כדי לקבל את כולה?', btn: 'המשך ←',
      win: 'נכון. ' + m('DC = BD = 4') + ' ולכן ' + m('BC = 4 + 4 = 8') + '.',
      wrongSay: 'BD הוא חצי מהצלע, לא כולה. חשב כמה שווה DC ואז חבר.',
      opts: [
        { t: m('4') + ' ס״מ', f: 'זה BD, חלק מהצלע ולא כולה. צריך להוסיף גם את DC.' },
        { t: m('8') + ' ס״מ', c: true, f: 'D אמצע, לכן ' + m('DC = BD = 4') + ' ו־' + m('BC = 4 + 4 = 8') + '.' },
        { t: m('2') + ' ס״מ', f: 'חילקת שוב ב־2. BD כבר חצי מ־BC, ולא צריך לחלק פעם נוספת.' },
        { t: m('16') + ' ס״מ', f: 'הכפלת פעמיים. BC הוא BD ועוד DC בלבד, כלומר ' + m('4 + 4') + '.' }
      ],
      hints: ['תיכון מחלק את הצלע לשני חלקים שווים.', m('DC = BD = 4') + '.', m('BC = BD + DC = 4 + 4')]
    },
    {
      mode: 'scene', tA: 'תיכון שונה מגובה',
      sub: 'בחר איזה קטע מ־A אל BC מקיים ' + m('BD = DC') + '. הבחירה בכפתורים או במקלדת (Tab ו־Enter), בלי צורך בגרירה.',
      tip: 'לתיכון יש שני חצאים שווים. לגובה יש זווית ישרה, ולחוצה זווית יש שתי זוויות שוות.',
      cue: 'הפעל סימון, בחר את התיכון ואשר', cueDone: 'זיהית את התיכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש ABC שבו AB שונה מ־AC ושלושה קטעים מ־A אל BC: תיכון, גובה וחוצה זווית',
      nudge: { target: 'kindPick', text: 'הפעל את סימון BD = DC ובדוק איזה קטע מקיים אותו.' }, setup: kindScene
    },
    {
      mode: 'quiz', tA: 'מה בהכרח נכון?', sub: 'AD תיכון ל־BC במשולש ABC כללי. איזו טענה בהכרח נכונה?',
      tip: 'חשוב על ההגדרה של תיכון, ולא על תכונות של גובה או של חוצה זווית.', btn: 'המשך ←',
      win: 'נכון. ' + m('BD = DC') + ' היא ההגדרה של תיכון.',
      wrongSay: 'תיכון מוגדר לפי אמצע הצלע. בדוק איזו טענה נובעת רק מההגדרה.',
      opts: [
        { t: m('AD ⊥ BC'), f: 'זו תכונה של גובה. בתיכון כללי אין זווית ישרה.' },
        { t: m('BD = DC'), c: true, f: 'זו הגדרת התיכון: D אמצע BC.' },
        { t: 'AD חוצה את זווית A', f: 'זו תכונה של חוצה זווית. אין בכך הכרח בתיכון.' },
        { t: m('AD = BC ÷ 2'), f: 'זה נכון רק במקרה מיוחד של משולש ישר־זווית ב־A, ואינו נלמד כאן. בתיכון כללי אין שוויון כזה.' }
      ],
      hints: ['תיכון הולך לאמצע הצלע שמולו.', 'איזו טענה מדברת על שני חלקים שווים של BC?', m('BD = DC')]
    },
    {
      mode: 'scene', tA: 'שני משולשים, אותו שטח',
      sub: 'BC = 10 והגובה 6. הזז את D בגרירה, בכפתורי − ו־+ או בחיצים; מצא מתי השטחים שווים ובחר נימוק.',
      tip: 'שני המשולשים חולקים את אותו גובה. מה קורה לשטחים כשהבסיסים שווים?',
      cue: 'קבע D באמצע, לחץ "בדוק" ובחר נימוק', cueDone: 'מצאת ונימקת. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש ABC עם גובה 6 ונקודה D על BC; שני המשולשים ABD ו־ADC מוצגים עם השטחים שלהם',
      nudge: { target: 'areaControls', text: 'הזז את D בכפתורים או בחיצים עד ששני השטחים שווים.' }, setup: areaScene
    },
    {
      mode: 'quiz', tA: 'חישוב שטח',
      sub: 'במשולש ABC נתון ' + m('BC = 14') + ', ' + m('AB = 13') + ', ' + m('AC = 15') + ' והגובה מ־A הוא 12 ס״מ. AD תיכון. מה שטח ABD?',
      tip: 'חשב קודם את BD, ואז שטח משולש: בסיס כפול גובה וחלקי שתיים.', btn: 'המשך ←',
      win: 'נכון. ' + m('BD = 7') + ' ו־' + m('S = 7 × 12 ÷ 2 = 42') + '. שטחים שווים, אבל היקפים לא.',
      wrongSay: 'התיכון מחלק את הבסיס לשניים. אל תשכח את ½ בנוסחת השטח, ואל תחלק פעמיים.',
      opts: [
        { t: m('84') + ' סמ״ר', f: 'זה שטח המשולש כולו, או ' + m('7 × 12') + ' בלי ½. שטח ABD הוא חצי מהכול.' },
        { t: m('42') + ' סמ״ר', c: true, f: m('BD = 7') + ' ו־' + m('S = 7 × 12 ÷ 2 = 42') + '. שטח כל המשולש 84, והתיכון מחלק אותו לשניים שווים.' },
        { t: m('21') + ' סמ״ר', f: 'חילקת שוב ב־2 אחרי שכבר חילקת את הבסיס. BD כבר חצי מ־BC.' },
        { t: m('19') + ' סמ״ר', f: 'חיברת ' + m('7 + 12') + ' במקום להכפיל ולחצות. שטח הוא בסיס כפול גובה חלקי שתיים.' }
      ],
      hints: ['D אמצע BC, לכן BD הוא חצי מ־14.', m('BD = 7') + ', והגובה 12.', m('S = BD × 12 ÷ 2')]
    },
    {
      mode: 'scene', tA: 'מה אפשרי לאורך התיכון',
      sub: 'BC = 10, AB = 9, AC = 7. שנה את AD בגרירה, בכפתורי − ו־+ או בחיצים (Home ו־End לקצוות), ולחץ "בדוק".',
      tip: 'בכל אחד משני המשולשים סכום שתי צלעות חייב להיות גדול מהשלישית. שוויון נותן קו ישר.',
      cue: 'בדוק 4, אחר כך 12, ואז 6', cueDone: 'מצאת את התחום. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שרטוט סכמטי של התיכון AD מהנקודה D באמצע BC; ידית משנה את אורך AD ומוצגים שני המשולשים ABD ו־ADC',
      nudge: { target: 'lenControls', text: 'שנה את AD בכפתורים או בחיצים ובדוק מתי שני המשולשים נסגרים.' }, setup: rangeScene
    },
    {
      mode: 'quiz', tA: 'איזה אורך אפשרי?',
      sub: 'באותם נתונים (' + m('BC = 10') + ', ' + m('AB = 9') + ', ' + m('AC = 7') + ') איזה אורך יכול להיות AD לפי אי־שוויון המשולש בשני המשולשים?',
      tip: 'AD חייב לקיים ' + m('4 < AD < 14') + ' ב־ABD וגם ' + m('2 < AD < 12') + ' ב־ADC.', btn: 'לסיכום ←',
      win: 'נכון. ' + m('4 < 6 < 12') + ', ובשני המשולשים כל סכום של שתי צלעות גדול מהשלישית.',
      wrongSay: 'בדוק את שני המשולשים: סכום שתי צלעות חייב להיות גדול מהשלישית, ולא שווה לה.',
      opts: [
        { t: m('3'), f: 'ב־ABD מתקבל ' + m('5 + 3 = 8 < 9') + ', לכן לא נסגר משולש.' },
        { t: m('6'), c: true, f: m('4 < 6 < 12') + ', ובשני המשולשים כל סכום של שתי צלעות גדול מהשלישית.' },
        { t: m('12'), f: 'ב־ADC מתקבל ' + m('7 + 5 = 12') + ', שוויון, כלומר קו ישר ולא משולש.' },
        { t: m('15'), f: 'גדול מדי: ' + m('AD < 14') + ' כבר ב־ABD, כי ' + m('9 + 5 = 14') + '.' }
      ],
      hints: ['בדוק כל אחד מהמשולשים ABD ו־ADC בנפרד.', 'ב־ABD: ' + m('4 < AD < 14') + '. ב־ADC: ' + m('2 < AD < 12') + '.', 'האורך חייב לקיים את שני התנאים יחד.']
    },
    {
      mode: 'finish', tA: 'סיימת את התיכון במשולש',
      sub: 'משחק אחד מכסה את הרעיון המרכזי בלבד: הגדרה, חצי צלע, שטחים שווים, תיכון מול גובה ותחום אורך. הוא אינו מחליף את דפי העבודה ברמות, את סקיצת המשולש לפי צלעות ואת המשימות במערכת צירים.',
      tip: 'כל הכבוד. תיכון הולך לאמצע, מחלק שטח לשניים, ואינו בהכרח גובה או חוצה זווית.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'מה שלמדת:',
      formula: m('BD = DC') + ' · ' + m('S(ABD) = S(ADC)') + ' · ' + m('4 < AD < 12')
    }
  ];

  var BONUS = [
    { q: 'BD = 3x − 1 ו־DC = x + 7, AD תיכון. מה אורך BC?', math: '3x − 1 = x + 7', o: [
      ['22', true, m('3x − 1 = x + 7') + ', ' + m('x = 4') + ', ' + m('BD = 11') + ', ' + m('BC = 22') + '.'],
      ['11', false, 'זה BD בלבד. BC הוא BD ועוד DC.'],
      ['4', false, 'זה x. עצרת באמצע; צריך להציב ולחבר.']] },
    { q: 'BD = 2x + 3 ו־DC = 5x − 6, AD תיכון. מה אורך BC?', math: '2x + 3 = 5x − 6', o: [
      ['18', true, m('2x + 3 = 5x − 6') + ', ' + m('x = 3') + ', ' + m('BD = 9') + ', ' + m('BC = 18') + '.'],
      ['9', false, 'זה BD בלבד. BC הוא BD ועוד DC.'],
      ['3', false, 'זה x. עצרת באמצע; צריך להציב ולחבר.']] },
    { q: 'נתון B(0, 0), C(8, 0), A(2, 6) ו־AD תיכון. מה שטח ABD?', math: 'D(4, 0)', o: [
      ['12', true, 'אמצע BC הוא D(4, 0), ' + m('BD = 4') + ', ולכן ' + m('S = 4 × 6 ÷ 2 = 12') + '.'],
      ['24', false, 'זה שטח המשולש כולו, או ' + m('4 × 6') + ' בלי ½.'],
      ['6', false, 'חילקת שוב ב־2 אחרי שכבר חילקת את הבסיס.']] }
  ];

  function bonusMachine(box, ctx) {
    var i = 0, done = false;
    box.innerHTML = '<div class="bTitle">תרגול נוסף: תיכון באלגברה</div>'
      + '<div class="bSub">בחר את התשובה בכפתורים; Tab ו־Enter עובדים גם הם.</div>'
      + '<div class="bChip" data-q dir="rtl"></div><div data-opts style="display:flex;flex-direction:column;gap:8px"></div>'
      + '<div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
      + '<button type="button" class="bDice" data-next style="min-height:44px" hidden>תרגיל הבא</button>';
    var q = box.querySelector('[data-q]'), opts = box.querySelector('[data-opts]'), ok = box.querySelector('[data-ok]'), nx = box.querySelector('[data-next]');
    function show() {
      var ex = BONUS[i]; done = false;
      q.textContent = ex.q; ok.hidden = true; nx.hidden = true; opts.innerHTML = '';
      ex.o.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'bDice'; b.style.minHeight = '44px'; b.textContent = o[0];
        b.addEventListener('click', function () {
          if (done) return;
          ok.hidden = false; ok.innerHTML = '';
          var span = document.createElement('span');
          span.textContent = o[1] ? 'נכון! ' : 'עוד לא: ';
          ok.appendChild(span); ok.append(o[2].replace(/[\u2066\u2069]/g, ''));
          ok.style.color = o[1] ? GOOD : BAD; ctx.sfx(o[1] ? 'correct' : 'error');
          if (o[1]) { done = true; nx.hidden = false; nx.textContent = i === BONUS.length - 1 ? 'מההתחלה' : 'תרגיל הבא'; }
        });
        opts.appendChild(b);
      });
    }
    nx.addEventListener('click', function () { i = (i + 1) % BONUS.length; ctx.sfx('click'); show(); });
    show();
  }

  window.NoamGame.boot({
    slug: 'triangle-median-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חצי צלע מול צלע שלמה', math: '4 + 4 = 8' },
      { step: 4, name: 'הגדרת התיכון', math: 'BD = DC' },
      { step: 6, name: 'שטח משולש עם תיכון', math: '7 × 12 ÷ 2 = 42' },
      { step: 8, name: 'אי־שוויון המשולש בשני משולשים', math: '4 < AD < 12' }
    ],
    bonus: {
      label: 'תרגול נוסף: תיכון באלגברה', closeLabel: 'סגור את התרגול',
      hint: 'שלוש שאלות קצרות על תיכון עם משוואות ושטח.', setup: bonusMachine
    }
  });
}());
