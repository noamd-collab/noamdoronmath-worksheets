/**
 * משולש שווה־שוקיים — היכרות, חישוב והוכחה קצרה.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 300;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = '#f59e0b', GOOD = '#1d7a46', MUTED = '#475569', BAD = '#b91c1c';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function svgText(x, y, text, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif"'
      + ' font-size="' + (size || 15) + '" font-weight="700" fill="' + (colour || INK) + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function equalTick(a, b, colour) {
    var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var ux = dx / len, uy = dy / len, nx = -uy * 8, ny = ux * 8;
    return '<line x1="' + (mx - nx - ux * 5) + '" y1="' + (my - ny - uy * 5) + '" x2="'
      + (mx + nx + ux * 5) + '" y2="' + (my + ny + uy * 5) + '" stroke="' + colour + '" stroke-width="3.5" stroke-linecap="round"/>';
  }

  function angleScene(ctx) {
    var angle = 60, solved = false;
    var baseY = 270, halfBase = 70, centerX = 201;
    ctx.draw('<style>#apexHandle:focus-visible .handleDot{stroke:' + WARM + ';stroke-width:5}</style>'
      + '<polygon id="triangle" points="" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line id="tickL" x1="0" y1="0" x2="0" y2="0" stroke="' + MAIN + '" stroke-width="3.5" stroke-linecap="round"/>'
      + '<line id="tickR" x1="0" y1="0" x2="0" y2="0" stroke="' + MAIN + '" stroke-width="3.5" stroke-linecap="round"/>'
      + '<path id="angleArc" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + '<text id="apexLabel" direction="ltr" font-family="Secular One, sans-serif" font-size="17" font-weight="700" fill="' + INK + '" text-anchor="middle">A</text>'
      + '<text id="baseLeft" direction="ltr" font-family="Secular One, sans-serif" font-size="14" fill="' + MAIN + '" text-anchor="middle">β</text>'
      + '<text id="baseRight" direction="ltr" font-family="Secular One, sans-serif" font-size="14" fill="' + MAIN + '" text-anchor="middle">β</text>'
      + '<g id="apexHandle" tabindex="0" role="slider" aria-label="זווית הראש A; חיצי המקלדת משנים אותה" aria-valuemin="32" aria-valuemax="100" aria-valuenow="60" aria-valuetext="זווית הראש 60 מעלות" style="cursor:ns-resize">'
      + '<circle class="handleHit" cx="0" cy="0" r="32" fill="transparent"/><circle class="handleDot" cx="0" cy="0" r="8" fill="' + WARM + '" stroke="#fff" stroke-width="2.5"/></g>');
    var handle = ctx.el('apexHandle');
    var controls = ctx.extra('<div class="stepper" dir="ltr"><div class="unit"><b>∠A</b>'
      + '<button type="button" data-angle="-2" aria-label="הקטן את זווית הראש בשתי מעלות">−</button>'
      + '<span class="var math" data-angle-value aria-live="polite">60°</span>'
      + '<button type="button" data-angle="2" aria-label="הגדל את זווית הראש בשתי מעלות">+</button></div></div>'
      + '<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>זוויות הבסיס שוות</b><span class="math" data-beta>60°</span></div>'
      + '<div><b>הבדיקה</b><span class="math" data-check>עוד לא 40°</span></div></div>');
    function render(acted) {
      var beta = (180 - angle) / 2;
      var rad = angle * Math.PI / 360;
      var height = halfBase / Math.tan(rad);
      var apexY = baseY - height;
      var A = { x: centerX, y: apexY }, B = { x: centerX - halfBase, y: baseY }, C = { x: centerX + halfBase, y: baseY };
      ctx.el('triangle').setAttribute('points', A.x + ',' + A.y + ' ' + B.x + ',' + B.y + ' ' + C.x + ',' + C.y);
      var l = ctx.el('tickL'), r = ctx.el('tickR');
      l.setAttribute('x1', (A.x + B.x) / 2 - 7); l.setAttribute('y1', (A.y + B.y) / 2 + 7);
      l.setAttribute('x2', (A.x + B.x) / 2 + 7); l.setAttribute('y2', (A.y + B.y) / 2 - 7);
      r.setAttribute('x1', (A.x + C.x) / 2 - 7); r.setAttribute('y1', (A.y + C.y) / 2 - 7);
      r.setAttribute('x2', (A.x + C.x) / 2 + 7); r.setAttribute('y2', (A.y + C.y) / 2 + 7);
      ctx.el('angleArc').setAttribute('d', 'M' + (centerX - 23 * Math.sin(rad)) + ' ' + (apexY + 23 * Math.cos(rad))
        + ' A23 23 0 0 1 ' + (centerX + 23 * Math.sin(rad)) + ' ' + (apexY + 23 * Math.cos(rad)));
      ctx.el('apexLabel').setAttribute('x', centerX); ctx.el('apexLabel').setAttribute('y', Math.max(17, apexY - 14));
      ctx.el('baseLeft').setAttribute('x', B.x + 13); ctx.el('baseLeft').setAttribute('y', baseY - 12);
      ctx.el('baseRight').setAttribute('x', C.x - 13); ctx.el('baseRight').setAttribute('y', baseY - 12);
      handle.setAttribute('transform', 'translate(' + centerX + ' ' + apexY + ')');
      handle.setAttribute('aria-valuenow', String(angle));
      handle.setAttribute('aria-valuetext', 'זווית הראש ' + angle + ' מעלות');
      controls.querySelector('[data-angle-value]').textContent = angle + '°';
      controls.querySelector('[data-beta]').textContent = beta + '°';
      controls.querySelector('[data-check]').textContent = angle === 40 ? 'כל אחת 70°' : 'צריך A = 40°';
      ctx.caption(m('(180° − ' + angle + '°) ÷ 2 = ' + beta + '°'));
      if (angle === 40) {
        ctx.note('בדיוק: שתי זוויות הבסיס יחד הן ' + m('180° − 40° = 140°'), 'good');
        if (acted && !solved) { solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
      } else if (angle === 60) {
        ctx.note('השוקיים המסומנות שוות, לכן זוויות הבסיס שוות. תחילה מחסרים את זווית הראש מ־' + m('180°') + ', ואז מחלקים לשתיים.');
      } else {
        ctx.note('הזוויות בבסיס שוות. חשב קודם את הסכום ' + m('180° − ' + angle + '°') + ', ואז חלק אותו בשתיים.');
      }
    }
    function commitAngle(next) {
      angle = clamp(Math.round(next / 2) * 2, 32, 100);
      ctx.sfx(angle === 40 ? 'correct' : 'tick');
      render(true);
    }
    controls.querySelectorAll('[data-angle]').forEach(function (b) {
      b.addEventListener('click', function () { commitAngle(angle + Number(b.getAttribute('data-angle'))); });
    });
    handle.addEventListener('keydown', function (e) {
      var delta = 0;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -2;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = 2;
      else return;
      e.preventDefault(); commitAngle(angle + delta);
    });
    ctx.drag(handle, {
      move: function (x, y) {
        var h = Math.max(1, baseY - y);
        var target = 2 * Math.atan(halfBase / h) * 180 / Math.PI;
        commitAngle(target);
      }
    });
    ctx.register('angleControls', controls);
    render(false);
  }

  function proofScene(ctx) {
    var A = { x: 201, y: 55 }, B = { x: 94, y: 252 }, C = { x: 308, y: 252 };
    ctx.draw('<polygon points="201,55 94,252 308,252" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + equalTick(A, B, MAIN) + equalTick(A, C, MAIN)
      + svgText(201, 42, 'A', 17, INK) + svgText(80, 266, 'B', 17, INK) + svgText(322, 266, 'C', 17, INK)
      + '<path d="M178 98 A27 27 0 0 1 224 98" fill="none" stroke="' + WARM + '" stroke-width="3"/>');
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>נתון</b><span class="math">AB = AC</span></div>'
      + '<div><b>צריך לנמק</b><span class="math">∠B = ∠C</span></div></div>'
      + '<div style="text-align:center;font-weight:700;margin-top:8px">בחר את המשפט שמצדיק את המסקנה.</div>');
    ctx.register('proofChoices', box);
    ctx.button('זוויות הבסיס במשולש שווה־שוקיים שוות', function () {
      ctx.sfx('correct'); ctx.caption(m('AB = AC ⇒ ∠B = ∠C'));
      ctx.note('נכון. ' + m('AB = AC') + ' אומר שהמשולש שווה־שוקיים; לכן זוויות הבסיס ' + m('∠B') + ' ו־' + m('∠C') + ' שוות.', 'good');
      ctx.burst(14); ctx.solved();
    }, { id: 'proofCorrect', target: 'proofChoices' });
    ctx.button('אם זוויות שוות, אז הצלעות שמולן שוות', function () {
      ctx.sfx('error'); ctx.note('זה המשפט ההפוך: הוא מסיק שוויון צלעות משוויון זוויות. כאן נתון שוויון צלעות וצריך להסיק שוויון זוויות.');
    }, { ghost: true, id: 'proofConverse' });
    ctx.button('סכום זוויות במשולש הוא 180°', function () {
      ctx.sfx('error'); ctx.note('סכום הזוויות נותן קשר כולל, אבל לבדו אינו מראה ש־' + m('∠B = ∠C') + '. השתמש בתכונת השוקיים השוות.');
    }, { ghost: true, id: 'proofSum' });
    ctx.button('חוצה זווית הראש מחלק את הראש לשתיים', function () {
      ctx.sfx('error'); ctx.note('לא נתון כאן חוצה זווית. הנתון הוא ' + m('AB = AC') + ', והוא מאפשר להשתמש במשפט על זוויות הבסיס.');
    }, { ghost: true, id: 'proofBisector' });
    ctx.note('נתון ' + m('AB = AC') + '. איזו תכונה מקשרת בין שתי השוקיים לזוויות הבסיס?');
  }

  function bisectorScene(ctx) {
    var A = { x: 120, y: 58 }, B = { x: 85.6, y: 250 }, C = { x: 283.6, y: 250 }, D = { x: 172.3, y: 250 };
    ctx.draw('<polygon points="120,58 85.6,250 283.6,250" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line x1="120" y1="58" x2="172.3" y2="250" stroke="' + MAIN + '" stroke-width="3.5" stroke-dasharray="8 5"/>'
      + '<path d="M114.9 87.6 Q120 89 127.2 87" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + '<path d="M127.2 87 Q133 84 138.1 80.1" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + svgText(120, 43, 'A', 17, INK) + svgText(72, 266, 'B', 17, INK) + svgText(296, 266, 'C', 17, INK)
      + svgText(172, 270, 'D', 15, MAIN) + svgText(108, 105, '25°', 13, WARM) + svgText(145, 99, '25°', 13, WARM));
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr)"><div><b>נתון</b><span class="math">∠A = 50°</span></div>'
      + '<div><b>AD חוצה את ∠A</b><span class="math">25° + 25°</span></div></div>'
      + '<div style="text-align:center;font-weight:700;margin-top:8px">איזו מסקנה נובעת מהנתון הזה בלבד?</div>');
    ctx.register('bisectorChoices', box);
    ctx.button('∠BAD = ∠DAC = 25°', function () {
      ctx.sfx('correct'); ctx.caption(m('50° ÷ 2 = 25°'));
      ctx.note('בדיוק. חוצה זווית מחלק את זווית הראש לשתי זוויות שוות. לא נתון כאן שוויון צלעות או קטעים אחרים.', 'good');
      ctx.burst(14); ctx.solved();
    }, { id: 'bisectorCorrect', target: 'bisectorChoices' });
    ctx.button('AB = AC', function () {
      ctx.sfx('error'); ctx.note('חוצה זווית לבדו אינו מוכיח שהשוקיים שוות. דרוש תנאי נוסף, למשל שהמשולש שווה־שוקיים.');
    }, { ghost: true, id: 'bisectorSides' });
    ctx.button('BD = DC', function () {
      ctx.sfx('error'); ctx.note('חוצה זווית אינו בהכרח תיכון. כדי להסיק ' + m('BD = DC') + ' צריך נימוק נוסף.');
    }, { ghost: true, id: 'bisectorMedian' });
    ctx.button('AD מאונך ל־BC', function () {
      ctx.sfx('error'); ctx.note('חוצה זווית אינו בהכרח גובה. אנכיות אינה נובעת מהנתון בלבד.');
    }, { ghost: true, id: 'bisectorAltitude' });
    ctx.note('זווית הראש היא ' + m('50°') + '. חוצה זווית יוצר שתי זוויות שוות; בדוק מה אפשר להסיק בלי להוסיף תנאים.');
  }

  function coincideScene(ctx) {
    var d = 2, solved = false, done = { median: false, altitude: false, bisector: false };
    var X0 = 116, S = 17, baseY = 262;
    var A = { x: X0 + 5 * S, y: baseY - 12 * S }, B = { x: X0, y: baseY }, C = { x: X0 + 10 * S, y: baseY };
    ctx.draw('<style>#dHandle:focus-visible .handleDot{stroke:' + WARM + ';stroke-width:5}</style>'
      + '<polygon points="' + A.x + ',' + A.y + ' ' + B.x + ',' + B.y + ' ' + C.x + ',' + C.y + '" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + equalTick(A, B, MAIN) + equalTick(A, C, MAIN)
      + '<line id="adLine" x1="' + A.x + '" y1="' + A.y + '" x2="0" y2="' + baseY + '" stroke="' + MAIN + '" stroke-width="3.5" stroke-dasharray="8 5"/>'
      + '<path id="rightMark" d="" fill="none" stroke="' + GOOD + '" stroke-width="3"/>'
      + svgText(A.x, A.y - 12, 'A', 17, INK) + svgText(B.x - 14, baseY + 4, 'B', 17, INK) + svgText(C.x + 14, baseY + 4, 'C', 17, INK)
      + '<text id="dLabel" direction="ltr" font-family="Secular One, sans-serif" font-size="16" font-weight="700" fill="' + MAIN + '" text-anchor="middle" y="' + (baseY + 28) + '">D</text>'
      + '<g id="dHandle" tabindex="0" role="slider" aria-label="הנקודה D על הבסיס BC; חיצי המקלדת מזיזים אותה" aria-valuemin="1" aria-valuemax="9" aria-valuenow="2" aria-valuetext="BD שווה 2" style="cursor:ew-resize">'
      + '<circle class="handleHit" cx="0" cy="0" r="32" fill="transparent"/><circle class="handleDot" cx="0" cy="0" r="8" fill="' + WARM + '" stroke="#fff" stroke-width="2.5"/></g>');
    var handle = ctx.el('dHandle');
    var btnStyle = 'style="min-width:44px;min-height:44px"';
    var box = ctx.extra('<div class="stepper" dir="ltr"><div class="unit"><b>BD</b>'
      + '<button type="button" data-d="-1" aria-label="הזז את D צעד אחד שמאלה">◀</button>'
      + '<span class="var math" data-dval aria-live="polite">2</span>'
      + '<button type="button" data-d="1" aria-label="הזז את D צעד אחד ימינה">▶</button></div></div>'
      + '<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)"><div><b>∠ADB</b><span class="math" data-adb></span></div>'
      + '<div><b>∠BAD</b><span class="math" data-bad></span></div><div><b>∠DAC</b><span class="math" data-dac></span></div></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px">'
      + '<button type="button" data-prop="median" aria-pressed="false" ' + btnStyle + '>AD תיכון</button>'
      + '<button type="button" data-prop="altitude" aria-pressed="false" ' + btnStyle + '>AD גובה</button>'
      + '<button type="button" data-prop="bisector" aria-pressed="false" ' + btnStyle + '>AD חוצה את ∠A</button></div>');
    function deg(u, v) {
      var c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
      return Math.round(Math.acos(clamp(c, -1, 1)) * 1800 / Math.PI) / 10;
    }
    function render() {
      var x = X0 + S * d, adb = deg([5 - d, 12], [-d, 0]);
      var bad = deg([-5, -12], [d - 5, -12]), dac = deg([5, -12], [d - 5, -12]);
      ctx.el('adLine').setAttribute('x2', x);
      ctx.el('dLabel').setAttribute('x', x);
      ctx.el('rightMark').setAttribute('d', d === 5 ? 'M' + (x - 12) + ' ' + baseY + ' L' + (x - 12) + ' ' + (baseY - 12) + ' L' + x + ' ' + (baseY - 12) : '');
      handle.setAttribute('transform', 'translate(' + x + ' ' + baseY + ')');
      handle.setAttribute('aria-valuenow', String(d));
      handle.setAttribute('aria-valuetext', 'BD שווה ' + d);
      box.querySelector('[data-dval]').textContent = String(d);
      box.querySelector('[data-adb]').textContent = adb + '°';
      box.querySelector('[data-bad]').textContent = bad + '°';
      box.querySelector('[data-dac]').textContent = dac + '°';
      ctx.caption(m('BD = ' + d + ',  DC = ' + (10 - d)));
      if (d === 5) ctx.note('באמצע הבסיס: ' + m('BD = DC = 5') + ', ' + m('∠ADB = 90°') + ' ו־' + m('∠BAD = ∠DAC') + '. בדיקה: ' + m('5² + 12² = 13²') + '. סמן את שלוש התכונות.', 'good');
      else ctx.note('כאן ' + m('BD ≠ DC') + ' וגם הזוויות אינן שוות. הזז את D עד שתכונה אחת מתקיימת, ובדוק אם שאר התכונות מתקיימות איתה.');
    }
    function finish() {
      if (!solved && d === 5 && done.median && done.altitude && done.bisector) {
        solved = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved();
      }
    }
    function move(next) {
      d = clamp(Math.round(next), 1, 9);
      ctx.sfx(d === 5 ? 'correct' : 'tick'); render();
    }
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { move(d + Number(b.getAttribute('data-d'))); });
    });
    box.querySelectorAll('[data-prop]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-prop');
        if (d !== 5) { ctx.sfx('error'); ctx.note('בעמדה הזו התכונה אינה מתקיימת. הזז את D לאמצע הבסיס, כך ש־' + m('BD = 5') + ', ואז בדוק שוב.'); return; }
        done[key] = true; b.setAttribute('aria-pressed', 'true'); ctx.sfx('click');
        finish();
      });
    });
    handle.addEventListener('keydown', function (e) {
      var delta = 0;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -1;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = 1;
      else return;
      e.preventDefault(); move(d + delta);
    });
    ctx.drag(handle, { move: function (x) { move((x - X0) / S); } });
    ctx.register('coincideControls', box);
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'משולש שווה־שוקיים', sub: 'מזהים שוקיים, מחשבים זוויות ומנמקים מסקנה אחת בכל פעם.',
      tip: 'שלום, אני אליהו. נכיר את השוקיים השוות, את זוויות הבסיס ואת מה שחוצה זווית באמת מוכיח.',
      emoji: '🔺', eq: m('AB = AC'),
      note: 'במשולש שווה־שוקיים השוקיים שוות וגם זוויות הבסיס שוות. בכל סצנה אפשר לפעול בגרירה, בכפתורים או בחיצים.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'משנים את זווית הראש',
      sub: 'שנה את הזווית בגרירה, בכפתורים או בחיצים. חשב את שתי זוויות הבסיס השוות.',
      tip: 'השוקיים השוות יוצרות זוויות בסיס שוות. שנה את זווית הראש ל־40° וחשב כל זווית בסיס.',
      cue: 'קבע A = 40° ובדוק את זוויות הבסיס', cueDone: 'כל זווית בסיס היא 70°. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שווה־שוקיים עם שתי שוקיים מסומנות כשוות, זווית ראש שאפשר לשנות וזוויות בסיס שוות',
      nudge: { target: 'angleControls', text: 'השתמש בחיצי המקלדת, או בכפתורי הפלוס והמינוס, כדי להגיע ל־40°.' }, setup: angleScene
    },
    {
      mode: 'quiz', tA: 'מחשבים זווית בסיס', sub: 'במשולש שווה־שוקיים זווית הראש היא ' + m('36°') + '. מה גודל כל זווית בסיס?',
      tip: 'תחילה חשב כמה נשאר ל־' + m('180°') + ' אחרי זווית הראש; רק אז חלק בשתיים.', btn: 'המשך ←',
      win: 'נכון. ' + m('(180° − 36°) ÷ 2 = 72°') + '.', wrongSay: 'זכור שזוויות הבסיס שוות, אבל יש לחלק רק אחרי שמחסרים מ־180°.',
      opts: [
        { t: m('54°'), f: 'חיסרת את זווית הראש מ־90° במקום מ־' + m('180°') + '. סכום זוויות המשולש הוא 180°.' },
        { t: m('72°'), c: true, f: m('(180° − 36°) ÷ 2 = 72°') + '. שתי זוויות הבסיס שוות.' },
        { t: m('144°'), f: 'זה הסכום של שתי זוויות הבסיס, לא הגודל של כל אחת. צריך לחלק בשתיים.' },
        { t: m('36°'), f: 'העתקת את זווית הראש. קודם מחסרים אותה מ־' + m('180°') + ' ואז מחלקים את היתרה לשתיים.' }
      ],
      hints: ['סכום שלוש זוויות במשולש הוא ' + m('180°') + '.', 'אחרי שמחסרים ' + m('36°') + ', נשארות ' + m('144°') + ' לשתי זוויות הבסיס.', m('144° ÷ 2 = 72°')]
    },
    {
      mode: 'scene', tA: 'בוחרים נימוק להוכחה', sub: 'נתון ' + m('AB = AC') + '. בנה את הצעד שמצדיק ' + m('∠B = ∠C') + '.',
      tip: 'נתון ששתי השוקיים שוות. בחר את המשפט שמסיק מכך שזוויות הבסיס שוות.',
      cue: 'בחר את הנימוק התקף', cueDone: 'הנימוק מתאים לנתון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש עם קודקוד A ושתי שוקיים AB ו־AC המסומנות כשוות; צריך לנמק שזוויות B ו־C שוות',
      nudge: { target: 'proofChoices', text: 'חפש את המשפט הישיר על זוויות בסיס במשולש שווה־שוקיים.' }, setup: proofScene
    },
    {
      mode: 'quiz', tA: 'המשפט ההפוך', sub: 'במשולש ' + m('ABC') + ' נתון ' + m('∠B = ∠C') + '. אילו צלעות שוות?',
      tip: 'הזוויות השוות נמצאות מול צלעות שוות. בדוק איזו צלע מול כל זווית בסיס.', btn: 'המשך ←',
      win: 'נכון. זוויות בסיס שוות גוררות שוויון בין השוקיים שמולן.',
      wrongSay: 'הצלע שמול זווית B היא AC, ומול זווית C היא AB.',
      opts: [
        { t: m('AB = BC'), f: m('AB') + ' ו־' + m('BC') + ' אינן הצלעות שמול שתי הזוויות השוות.' },
        { t: m('AC = BC'), f: m('BC') + ' מול זווית A, לא מול אחת מזוויות הבסיס הנתונות.' },
        { t: m('AB = AC'), c: true, f: 'הצלע ' + m('AC') + ' מול ' + m('∠B') + ', והצלע ' + m('AB') + ' מול ' + m('∠C') + '. לכן השוקיים שוות.' },
        { t: m('AB = AC = BC'), f: 'שוויון של שתי זוויות בסיס קובע שתי שוקיים שוות, אבל אינו קובע שכל שלוש הצלעות שוות.' }
      ],
      hints: ['במשולש, זווית גדולה נמצאת מול צלע גדולה; כאן הזוויות שוות.', 'מצא את הצלע שמול ' + m('∠B') + ' ואת הצלע שמול ' + m('∠C') + '.', m('∠B') + ' מול ' + m('AC') + ', ו־' + m('∠C') + ' מול ' + m('AB') + '.']
    },
    {
      mode: 'scene', tA: 'חוצה זווית הראש', sub: 'זווית הראש היא 50°. בחר מסקנה תקפה בלבד; חוצה זווית אינו בהכרח תיכון או גובה.',
      tip: 'חוצה זווית הראש מחלק 50° לשתי זוויות שוות. בדוק מה נובע מכך בלבד, בלי להניח שצלעות או קטעים אחרים שווים.',
      cue: 'בחר מסקנה שנובעת מהנתון בלבד', cueDone: 'בחרת מסקנה תקפה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שאינו מסומן כשווה־שוקיים; זווית הראש 50 מעלות וחוצה זווית מחלק אותה לשתי זוויות של 25 מעלות',
      nudge: { target: 'bisectorChoices', text: 'הנתון קובע רק את שתי זוויות החלק של זווית הראש. אל תניח שוויון צלעות, תיכון או גובה.' }, setup: bisectorScene
    },
    {
      mode: 'quiz', tA: 'מוצאים את זווית הראש', sub: 'במשולש שווה־שוקיים כל אחת מזוויות הבסיס היא ' + m('65°') + '. מה זווית הראש?',
      tip: 'שתי זוויות הבסיס יחד הן ' + m('130°') + '. החסר את הסכום מ־' + m('180°') + '.', btn: 'המשך ←',
      win: 'מצוין. זווית הראש היא היתרה עד ' + m('180°') + '.', wrongSay: 'חבר תחילה את שתי זוויות הבסיס ואז החסר את הסכום מ־180°.',
      opts: [
        { t: m('65°'), f: 'העתקת זווית בסיס אחת. צריך להתחשב בשתיהן.' },
        { t: m('115°'), f: 'חיסרת רק ' + m('65°') + ' פעם אחת; שתי זוויות הבסיס יחד הן ' + m('130°') + '.' },
        { t: m('130°'), f: 'זה סכום זוויות הבסיס, לא זווית הראש. החסר אותו מ־180°.' },
        { t: m('50°'), c: true, f: m('65° + 65° = 130°') + ', ולכן ' + m('180° − 130° = 50°') + '.' }
      ],
      hints: ['יש שתי זוויות בסיס, וכל אחת ' + m('65°') + '.', m('65° + 65° = 130°') + '.', m('180° − 130° = 50°')]
    },
    {
      mode: 'quiz', tA: 'מה חוצה זווית מוכיח?', sub: 'מה אפשר להסיק רק מנתון שחוצה זווית מחלק את הזווית לשתי זוויות שוות?',
      tip: 'הפרד בין שוויון הזוויות שנוצר לבין תכונות נוספות שדורשות תנאים נוספים.', btn: 'המשך ←',
      win: 'בדיוק. חוצה זווית מבטיח שתי זוויות שוות; הוא לא מוכיח לבדו תכונת צלעות או קטעים.',
      wrongSay: 'אל תוסיף הנחה שהמשולש שווה־שוקיים. בדוק מה ההגדרה של חוצה זווית בלבד.',
      opts: [
        { t: 'שתי צלעות המשולש שוות', f: 'שוויון צלעות דורש תנאי נוסף; חוצה זווית לבדו אינו מוכיח שמשולש שווה־שוקיים.' },
        { t: 'הקטע הוא גם תיכון', f: 'חוצה זווית אינו בהכרח תיכון. צריך לדעת שהוא גם עובר באמצע הצלע שמולו.' },
        { t: 'רק שתי הזוויות שנוצרו שוות', c: true, f: 'זה בדיוק הנתון: חוצה הזווית יוצר שתי זוויות שוות, ולא בהכרח שוויון צלעות או קטעים.' },
        { t: 'הקטע הוא גם גובה', f: 'חוצה זווית אינו בהכרח מאונך לצלע שמולו; גובה דורש תנאי של אנכיות.' }
      ],
      hints: ['חוצה זווית מחלק זווית אחת לשני חלקים שווים.', 'מה מוגדר ישירות: שוויון זוויות, או גם שוויון צלעות?', 'בלי תנאי נוסף, אל תסיק תיכון, גובה או שוויון צלעות.']
    },
    {
      mode: 'scene', tA: 'שלושה תפקידים לקטע אחד',
      sub: 'במשולש ' + m('AB = AC = 13') + ' ו־' + m('BC = 10') + ' הזז את D על הבסיס בגרירה, בכפתורי ◀ ▶ או בחיצי המקלדת.',
      tip: 'מצא איפה D עושה את AD לתיכון, לגובה ולחוצה זווית ראש בבת אחת, ואז סמן את שלוש התכונות בכפתורים.',
      cue: 'הגע ל־BD = 5 וסמן שלוש תכונות', cueDone: 'באמצע הבסיס שלוש התכונות מתלכדות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שווה־שוקיים עם שוקיים 13 ובסיס 10, ונקודה D שאפשר להזיז על הבסיס; רק באמצע AD הוא גם תיכון, גם גובה וגם חוצה זווית ראש',
      nudge: { target: 'coincideControls', text: 'השתמש בחיצי המקלדת או בכפתורי ◀ ▶ כדי להזיז את D עד BD = 5.' }, setup: coincideScene
    },
    {
      mode: 'quiz', tA: 'מהתלכדות לזווית', sub: m('AB = AC') + ', הנקודה D היא אמצע ' + m('BC') + ' ו־' + m('∠BAD = 20°') + '. מה גודל ' + m('∠B') + '?',
      tip: 'באמצע הבסיס AD הוא גם גובה, ולכן ' + m('∠ADB = 90°') + '. אחר כך השתמש בסכום זוויות המשולש ABD.', btn: 'המשך ←',
      win: 'נכון. ' + m('∠B = 180° − 90° − 20° = 70°') + '.', wrongSay: 'AD הוא גם גובה, לכן ב־ABD יש זווית ישרה. חסר אותה ואת ' + m('20°') + ' מ־' + m('180°') + '.',
      opts: [
        { t: m('20°'), f: 'העתקת את ' + m('∠BAD') + '. זו זווית בראש, לא זווית הבסיס B.' },
        { t: m('110°'), f: 'זו הזווית הצמודה לבסיס (' + m('180° − 70°') + '). זווית הבסיס עצמה קטנה מ־' + m('90°') + '.' },
        { t: m('80°'), f: 'חיסרת רק ' + m('10°') + ' מ־' + m('90°') + ', כאילו ' + m('∠BAD') + ' היא חצי מ־' + m('20°') + '. הנתון הוא ' + m('20°') + ' עצמן.' },
        { t: m('70°'), c: true, f: m('180° − 90° − 20° = 70°') + '. בדיקה: זווית הראש ' + m('40°') + ', ובסיס ' + m('(180° − 40°) ÷ 2 = 70°') + '.' }
      ],
      hints: ['באמצע הבסיס AD הוא תיכון, גובה וחוצה זווית ראש.', m('∠ADB = 90°') + ', כי AD גובה.', m('180° − 90° − 20° = 70°')]
    },
    {
      mode: 'quiz', tA: 'משפט הפוך: תיכון וגובה', sub: 'נתון ש־AD הוא גם תיכון וגם גובה לבסיס BC. מה מסיקים ומדוע?',
      tip: 'חפש משולשים חפיפים: מה שווה בשני המשולשים ABD ו־ACD, ואיזו צלע משותפת להם?', btn: 'המשך ←',
      win: 'נכון. ' + m('BD = DC') + ', ' + m('∠ADB = ∠ADC = 90°') + ' ו־AD משותפת, לכן המשולשים חפיפים (צ.ז.צ) ו־' + m('AB = AC') + '.',
      wrongSay: 'נדרש נימוק מלא: שני משולשים חפיפים, ומהם שוויון השוקיים.',
      opts: [
        { t: 'AB = AC, כי המשולשים ABD ו־ACD חפיפים (צ.ז.צ)', c: true, f: 'צלע ' + m('BD = DC') + ', זווית ' + m('90°') + ' משני הצדדים, ו־AD משותפת. החפיפה נותנת ' + m('AB = AC') + '.' },
        { t: 'רק ' + m('AB ∥ AC') + ' מוכח', f: 'AB ו־AC נפגשות בנקודה A, אז אינן מקבילות. זה אינו תקף.' },
        { t: 'AB = AC, רק משום ש־AD חוצה את זווית A', f: 'חוצה זווית לבדו אינו מספיק, כמו בסצנה הקודמת. כאן הנימוק הוא תיכון וגובה יחד.' },
        { t: 'AB = AC, כי כל תיכון מבטיח שוקיים שוות', f: 'בכל משולש יש תיכונים. במשולש 3-4-5 התיכון ליתר אינו גובה והמשולש אינו שווה־שוקיים.' }
      ],
      hints: ['צריך נימוק, לא רק מסקנה.', 'השווה את ABD ו־ACD: צלע, זווית וצלע.', 'חפיפה (צ.ז.צ) נותנת ' + m('AB = AC') + '.']
    },
    {
      mode: 'quiz', tA: 'שוקיים עם נעלם', sub: 'במשולש שווה־שוקיים זוויות הבסיס הן ' + m('(3x + 10)°') + ' ו־' + m('(5x − 20)°') + '. מה זווית הראש?',
      tip: 'זוויות הבסיס שוות: פתור משוואה, חשב בסיס אחד, ואז החסר את שתי זוויות הבסיס מ־' + m('180°') + '.', btn: 'לסיכום ←',
      win: 'נכון. ' + m('x = 15') + ', כל זווית בסיס ' + m('55°') + ', וראש ' + m('180° − 110° = 70°') + '.',
      wrongSay: 'פתור קודם את המשוואה לבסיס; השאלה היא על זווית הראש.',
      opts: [
        { t: m('70°'), c: true, f: m('3x + 10 = 5x − 20') + ' נותן ' + m('x = 15') + '; בסיס ' + m('55°') + ', וראש ' + m('180° − 2 · 55° = 70°') + '.' },
        { t: m('55°'), f: 'זו זווית בסיס אחת, לא זווית הראש. נשאר להחסיר שתי זוויות בסיס מ־' + m('180°') + '.' },
        { t: m('110°'), f: 'זה סכום שתי זוויות הבסיס. זווית הראש היא היתרה עד ' + m('180°') + '.' },
        { t: m('15°'), f: 'זה ערך x, לא זווית. צריך להציב ' + m('x = 15') + ' ולהמשיך לחשב.' }
      ],
      hints: ['זוויות הבסיס שוות, לכן ' + m('3x + 10 = 5x − 20') + '.', m('30 = 2x') + ', ולכן ' + m('x = 15') + ' ובסיס ' + m('55°') + '.', m('180° − 55° − 55° = 70°')]
    },
    {
      mode: 'finish', tA: 'סיימת את המשולש השווה־שוקיים',
      sub: 'המשפט הישיר והמשפט ההפוך מחברים בין שתי השוקיים לזוויות הבסיס. תיכון וגובה לבסיס מתלכדים רק במשולש שווה־שוקיים.',
      tip: 'כל הכבוד. זיהית, חישבת ונימקת — בלי לייחס לחוצה זווית תכונות שלא נתונות.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'הקשר שלמדת:',
      formula: m('AB = AC ⇔ ∠B = ∠C')
    }
  ];

  window.NoamGame.boot({
    slug: 'isosceles-proof', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב זוויות בסיס', math: '(180° − A) ÷ 2' },
      { step: 4, name: 'המשפט ההפוך', math: '∠B = ∠C ⇒ AB = AC' },
      { step: 6, name: 'קשר זוויות במשולש', math: '65° + 65° + 50° = 180°' },
      { step: 7, name: 'נימוק תקף לחוצה זווית', math: '50° ÷ 2 = 25°' }
      ,{ step: 9, name: 'מהתלכדות לזווית בסיס', math: '180° − 90° − 20° = 70°' },
      { step: 10, name: 'משפט הפוך וחפיפה', math: 'ABD ≅ ACD ⇒ AB = AC' },
      { step: 11, name: 'משוואה בשווה־שוקיים', math: '3x + 10 = 5x − 20' }
    ],
    bonus: {
      label: 'מכונת זוויות הבסיס', closeLabel: 'סגור את המכונה',
      hint: 'קבל זווית ראש זוגית חדשה וחשב כל זווית בסיס.',
      setup: function (box, ctx) {
        var apex = 40, guess = 0;
        box.innerHTML = '<div class="bTitle">מכונת זוויות הבסיס</div>'
          + '<div class="bSub">זווית הראש תמיד זוגית עד 100°. חשב זווית בסיס אחת, שהיא מחצית מהיתרה.</div>'
          + '<div class="bChip" data-apex dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit"><b>β</b>'
          + '<button type="button" data-delta="-1" aria-label="הקטן את הניחוש במעלה אחת">−</button>'
          + '<span class="var math" data-guess aria-live="polite">0°</span>'
          + '<button type="button" data-delta="1" aria-label="הגדל את הניחוש במעלה אחת">+</button></div></div>'
          + '<div class="bForms" data-forms dir="ltr" hidden></div>'
          + '<div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-check>בדוק</button>'
          + '<button type="button" class="bDice" data-roll>🎲 זווית חדשה</button>';
        var forms = box.querySelector('[data-forms]'), ok = box.querySelector('[data-ok]');
        function draw() {
          box.querySelector('[data-apex]').textContent = 'A = ' + apex + '°';
          box.querySelector('[data-guess]').textContent = guess + '°';
          forms.hidden = true; ok.hidden = true;
        }
        box.querySelectorAll('[data-delta]').forEach(function (b) {
          b.addEventListener('click', function () {
            guess = clamp(guess + Number(b.getAttribute('data-delta')), 0, 90);
            ctx.sfx('click'); box.querySelector('[data-guess]').textContent = guess + '°';
            forms.hidden = true; ok.hidden = true;
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var answer = (180 - apex) / 2;
          forms.innerHTML = '<div>(180° − ' + apex + '°) ÷ 2 = ' + answer + '°</div>';
          forms.hidden = false; ok.hidden = false;
          if (guess === answer) {
            ok.textContent = 'נכון! שתי זוויות הבסיס שוות, וכל אחת ' + answer + '°.';
            ok.style.color = GOOD; ctx.sfx('correct');
          } else {
            ok.textContent = 'עוד לא. קודם חשב ' + (180 - apex) + '°, ואז חלק את הסכום לשתיים.';
            ok.style.color = BAD; ctx.sfx('error');
          }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          apex = 20 + 2 * Math.floor(Math.random() * 41); guess = 0; ctx.sfx('click'); draw();
        });
        draw();
      }
    }
  });
}());
