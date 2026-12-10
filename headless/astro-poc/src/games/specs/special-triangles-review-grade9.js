/** נושא 21: מיון משולשים, סכום זוויות, והבחנה בין נתון למסקנה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft;
  var GOOD = '#1d7a46', WARM = '#b45309';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function label(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 16) + '" fill="' + (colour || INK) + '">' + value + '</text>';
  }
  function heb(x, y, value, size) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 14) + '" fill="' + INK + '">' + value + '</text>';
  }
  function handleMarkup(id, name, lo, hi, value) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + name + '" aria-valuemin="' + lo
      + '" aria-valuemax="' + hi + '" aria-valuenow="' + value + '" aria-valuetext="' + name + ': ' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="st-dot" r="10" fill="' + MAIN + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function focusStyle() {
    return '<style>#sceneSvg [role="slider"]:focus-visible .st-dot{stroke:#b45309;stroke-width:7}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '#sceneExtra button{min-width:44px;min-height:44px;white-space:normal}</style>';
  }
  function tuneButton(b, name) {
    b.setAttribute('aria-label', name || b.textContent);
    b.setAttribute('tabindex', '0');
    b.style.minHeight = '44px'; b.style.minWidth = '44px';
    return b;
  }
  function controlBox(ctx, title, unit, value, minus, plus, id) {
    var box = ctx.extra(focusStyle()
      + '<div class="sceneStrip" style="padding:10px;gap:8px"><b>' + title + '</b>'
      + '<div class="stepper" dir="ltr"><div class="unit">'
      + '<button type="button" data-st-shift="-1" aria-label="' + minus + '" tabindex="0">−</button>'
      + '<bdi class="var math" data-st-value aria-live="polite">' + value + unit + '</bdi>'
      + '<button type="button" data-st-shift="1" aria-label="' + plus + '" tabindex="0">+</button></div></div>'
      + '<div data-st-status role="status" aria-live="polite" style="font-size:14px"></div></div>');
    ctx.register(id, box);
    return box;
  }
  function connect(ctx, handle, box, config) {
    ctx.svg.setAttribute('role', 'group');
    box.querySelectorAll('[data-st-shift]').forEach(function (b) {
      tuneButton(b);
      b.addEventListener('click', function () { config.change(config.get() + Number(b.getAttribute('data-st-shift')) * config.step); });
    });
    handle.addEventListener('keydown', function (e) {
      var shift = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (shift) { e.preventDefault(); config.change(config.get() + shift * config.step); }
      else if (e.key === 'Home') { e.preventDefault(); config.change(config.min); }
      else if (e.key === 'End') { e.preventDefault(); config.change(config.max); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); config.check(); }
    });
    ctx.drag(handle, { move: function (x, y) { config.change(config.project(x, y)); }, end: config.check });
  }
  function success(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.solved();
    ctx.say('יפה! המיון מבוסס על הנתונים, לא על ניחוש מהציור.', { mood: 'happy', attn: true });
    ctx.burst(12);
  }

  // A true right triangle: the fixed horizontal leg is six units.
  // Its vertical leg changes in whole units, with 26 drawing units per unit.
  function legsScene(ctx) {
    var leg = 4, locked = false, selected = -1;
    ctx.draw('<polygon id="st-leg-triangle" points="" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3"/>'
      + '<path d="M80 250 L100 250 L100 270" fill="none" stroke="' + INK + '" stroke-width="2.5"/>'
      + '<g id="st-equal-ticks" display="none"><path d="M73 192 L87 192 M158 263 L158 277" stroke="' + GOOD + '" stroke-width="3"/></g>'
      + label(67, 293, 'A') + label(252, 293, 'B') + label(158, 314, 'AB = 6')
      + '<text id="st-leg-label" x="40" y="190" text-anchor="middle" direction="ltr" font-size="16" font-weight="700" fill="' + INK + '"></text>'
      + '<text id="st-c-label" x="80" y="140" text-anchor="middle" direction="ltr" font-size="16" font-weight="700">C</text>'
      + label(113, 241, '90°', 14)
      + handleMarkup('st-leg-handle', 'אורך הניצב AC; חיצים משנים ביחידה, Enter או רווח בודקים את המיון שנבחר', 3, 8, leg));
    var handle = ctx.el('st-leg-handle');
    var box = controlBox(ctx, 'אורך הניצב האנכי', '', leg, 'הקטן את AC ביחידה', 'הגדל את AC ביחידה', 'legControls');
    var choices = [
      'שווה־שוקיים וגם ישר־זווית',
      'שונה־צלעות וגם ישר־זווית',
      'שווה־צלעות וגם ישר־זווית'
    ];
    var buttons = [];
    function renderLeg() {
      var topY = 270 - 26 * leg;
      ctx.el('st-leg-triangle').setAttribute('points', '80,270 236,270 80,' + topY);
      ctx.el('st-equal-ticks').setAttribute('display', leg === 6 ? 'inline' : 'none');
      ctx.el('st-leg-label').setAttribute('y', (270 + topY) / 2);
      ctx.el('st-leg-label').textContent = 'AC = ' + leg;
      ctx.el('st-c-label').setAttribute('y', topY - 17);
      handle.setAttribute('transform', 'translate(80 ' + topY + ')');
      handle.setAttribute('aria-valuenow', String(leg));
      handle.setAttribute('aria-valuetext', 'AC באורך ' + leg + ', AB באורך 6; הזווית A ישרה');
      box.querySelector('[data-st-value]').textContent = String(leg);
      box.querySelector('[data-st-status]').textContent = 'נתון: ' + m('AB = 6, AC = ' + leg) + ', זווית A ישרה. היעד: שני ניצבים שווים ומיון מתאים.';
      ctx.caption(m('AB = 6 · AC = ' + leg + ' · ∠A = 90°'));
      buttons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(selected === i)); });
    }
    function checkLeg() {
      if (locked) return;
      if (leg !== 6) {
        ctx.note('המשימה היא לבנות שני ניצבים שווים. שנה את AC ל־6 בגרירה, בכפתורים או בחיצים; אחר כך בחר את המיון.'); return;
      }
      if (selected === 0) {
        locked = true;
        success(ctx, 'נכון: ' + m('AB = AC = 6') + ' ולכן המשולש שווה־שוקיים; הזווית ' + m('A') + ' מסומנת כישרה ולכן הוא גם ישר־זווית. אלה שני צירי מיון שונים.');
      } else if (selected === 1) {
        ctx.note('שונה־צלעות פירושו שלוש צלעות שונות. כאן שני הניצבים שווים, לכן המיון הזה אינו מתאים.'); ctx.sfx('error');
      } else if (selected === 2) {
        ctx.note('משולש שווה־צלעות הוא בעל שלוש זוויות של 60 מעלות, לכן אינו יכול להכיל זווית ישרה. כאן נתונות רק שתי צלעות שוות.'); ctx.sfx('error');
      } else ctx.note('הניצבים שווים. בחר עכשיו את המיון המדויק בכפתור, או Tab ואז Enter או רווח.');
    }
    choices.forEach(function (name, i) {
      var b = tuneButton(ctx.button(name, function () {
        if (locked) return;
        selected = i; renderLeg(); checkLeg();
      }, { id: 'st-leg-class-' + i, ghost: i !== 0 }), name);
      b.setAttribute('aria-pressed', 'false'); buttons.push(b);
    });
    connect(ctx, handle, box, {
      get: function () { return leg; }, step: 1, min: 3, max: 8,
      change: function (v) { if (locked) return; leg = clamp(Math.round(v), 3, 8); renderLeg(); },
      project: function (x, y) { return (270 - y) / 26; }, check: checkLeg
    });
    ctx.note('הזז את C עד ששני הניצבים שווים, ואז בחר גם מיון לפי צלעות וגם מיון לפי זוויות. גרירה, כפתורי פלוס ומינוס, או חיצים; Enter ורווח בודקים.');
    renderLeg();
  }

  function angleGeometry(a) {
    var rad = Math.PI / 180, b = 40, c = 140 - a;
    var length = 272 * Math.sin(c * rad) / Math.sin(a * rad);
    return { x: 65 + length * Math.cos(b * rad), y: 270 - length * Math.sin(b * rad), c: c };
  }
  function angleClass(a, c) {
    var largest = Math.max(a, 40, c);
    return largest > 90 ? 'קהה־זווית' : largest === 90 ? 'ישר־זווית' : 'חד־זוויות';
  }
  // Angles determine the intersection of two rays, so drawing and readings agree.
  function angleScanScene(ctx) {
    var alpha = 70, locked = false;
    var visited = { 'חד־זוויות': true, 'ישר־זווית': false, 'קהה־זווית': false };
    ctx.draw('<polygon id="st-angle-triangle" points="" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3"/>'
      + label(51, 295, 'B') + label(352, 295, 'C') + label(99, 258, '40°', 14)
      + '<text id="st-angle-c" x="305" y="258" text-anchor="middle" direction="ltr" font-size="14" font-weight="700"></text>'
      + '<text id="st-angle-a" x="201" y="100" text-anchor="middle" direction="ltr" font-size="16" font-weight="700"></text>'
      + '<path id="st-right-mark" d="" display="none" fill="none" stroke="' + GOOD + '" stroke-width="2.5"/>'
      + heb(201, 318, 'המיון נקבע לפי הגדולה בשלוש הזוויות', 13)
      + handleMarkup('st-angle-handle', 'זווית A; חיצים משנים בעשר מעלות, Enter או רווח בודקים', 50, 110, alpha));
    var handle = ctx.el('st-angle-handle');
    var box = controlBox(ctx, 'זווית A — עשר מעלות בכל צעד', '°', alpha, 'הקטן את A בעשר מעלות', 'הגדל את A בעשר מעלות', 'angleControls');
    function renderAngles() {
      var p = angleGeometry(alpha), category = angleClass(alpha, p.c);
      visited[category] = true;
      ctx.el('st-angle-triangle').setAttribute('points', p.x + ',' + p.y + ' 65,270 337,270');
      ctx.el('st-angle-c').textContent = p.c + '°';
      ctx.el('st-angle-a').setAttribute('x', p.x); ctx.el('st-angle-a').setAttribute('y', p.y - 16);
      ctx.el('st-angle-a').textContent = 'A = ' + alpha + '°';
      handle.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      handle.setAttribute('aria-valuenow', String(alpha));
      handle.setAttribute('aria-valuetext', 'A היא ' + alpha + ' מעלות, B היא 40, C היא ' + p.c + '; ' + category);
      var mark = ctx.el('st-right-mark');
      mark.setAttribute('display', alpha === 90 ? 'inline' : 'none');
      if (alpha === 90) {
        var u = { x: (65 - p.x), y: (270 - p.y) }, v = { x: (337 - p.x), y: (270 - p.y) };
        var lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y);
        var ux = 16 * u.x / lu, uy = 16 * u.y / lu, vx = 16 * v.x / lv, vy = 16 * v.y / lv;
        mark.setAttribute('d', 'M' + (p.x + ux) + ' ' + (p.y + uy) + ' L' + (p.x + ux + vx) + ' ' + (p.y + uy + vy) + ' L' + (p.x + vx) + ' ' + (p.y + vy));
      }
      box.querySelector('[data-st-value]').textContent = alpha + '°';
      box.querySelector('[data-st-status]').textContent = 'כעת: ' + category + '. נבדקו: '
        + Object.keys(visited).filter(function (k) { return visited[k]; }).join(' · ') + '. לסיום חזור ל־A = 90°.';
      ctx.caption(m(alpha + '° + 40° + ' + p.c + '° = 180°'));
      ctx.note('במשולש זה B קבועה ב־40 מעלות; C משלימה את הסכום ל־180 מעלות. בדוק את כל שלוש הזוויות: כעת המשולש ' + category + '.');
    }
    function checkAngles() {
      if (locked) return;
      if (!visited['ישר־זווית'] || !visited['קהה־זווית']) {
        ctx.note('עדיין חסר סוג במיון. בקר גם במשולש ישר־זווית וגם בקהה־זווית. נסה A = 90° ואז A = 100°, וחזור ל־90°.'); return;
      }
      if (alpha !== 90) { ctx.note('ראית את שלושת הסוגים. לסיום קבע A = 90° ובדוק שוב; אז C = 50°.'); return; }
      locked = true;
      success(ctx, 'נכון: ' + m('90° + 40° + 50° = 180°') + '. יש זווית ישרה ולכן המשולש ישר־זווית. חד־זוויות דורש שכל שלוש הזוויות קטנות מ־90 מעלות; קהה־זווית דורש זווית גדולה מ־90 מעלות.');
    }
    tuneButton(ctx.button('בדוק: ביקרתי בשלושת הסוגים וחזרתי לזווית ישרה', checkAngles, { id: 'st-angle-check' }));
    connect(ctx, handle, box, {
      get: function () { return alpha; }, step: 10, min: 50, max: 110,
      change: function (v) { if (locked) return; alpha = clamp(Math.round(v / 10) * 10, 50, 110); renderAngles(); },
      project: function (x, y) {
        var nearest = 50, best = Infinity;
        for (var a = 50; a <= 110; a += 10) {
          var gap = Math.abs(angleGeometry(a).y - y);
          if (gap < best) { best = gap; nearest = a; }
        }
        return nearest;
      }, check: checkAngles
    });
    renderAngles();
  }

  // Deliberately not to scale. The data labels stay invariant as the sketch bends.
  function evidenceScene(ctx) {
    var sketchX = 200, moved = false, locked = false;
    var picks = [-1, -1, -1], rows = [];
    ctx.draw(heb(201, 24, 'שרטוט המחשה בלבד — לא לפי קנה מידה', 14)
      + '<polygon id="st-evidence-triangle" points="" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3"/>'
      + label(60, 290, 'B') + label(342, 290, 'C') + label(201, 310, 'BC = 10')
      + '<text id="st-fact-ab" direction="ltr" text-anchor="middle" font-size="16" font-weight="700"></text>'
      + '<text id="st-fact-ac" direction="ltr" text-anchor="middle" font-size="16" font-weight="700"></text>'
      + '<text id="st-sketch-a" y="64" direction="ltr" text-anchor="middle" font-size="16" font-weight="700">A</text>'
      + handleMarkup('st-sketch-handle', 'מיקום A בשרטוט בלבד; חיצים מזיזים, Enter או רווח בודקים את סיווג הטענות', 70, 330, sketchX));
    var handle = ctx.el('st-sketch-handle');
    var box = controlBox(ctx, 'מזיזים את המראה — הנתונים נשארים', '', sketchX, 'הזז את A שמאלה בשרטוט בלבד', 'הזז את A ימינה בשרטוט בלבד', 'evidenceControls');
    var statements = [
      { label: 'AB = AC = 7', correct: 0, reason: 'זהו נתון מפורש: שני האורכים נכתבו ליד הצלעות.' },
      { label: 'המשולש שווה־שוקיים', correct: 1, reason: 'זו מסקנה: שתי הצלעות הנתונות שוות, ולכן המשולש שווה־שוקיים לפי הגדרתו.' },
      { label: 'המשולש ישר־זווית', correct: 2, reason: 'זו טענה שאינה נובעת מהנתונים. אין נתון של זווית ישרה; מראה השרטוט אינו מדידה ואינו נימוק.' }
    ];
    var names = ['נתון', 'מסקנה תקפה', 'לא נובע'];
    var list = document.createElement('div');
    list.style.cssText = 'display:grid;gap:12px;padding:10px;text-align:right';
    list.setAttribute('data-st-evidence-list', '');
    box.appendChild(list);
    statements.forEach(function (item, i) {
      var row = document.createElement('div');
      var heading = document.createElement('b'); heading.textContent = item.label;
      heading.dir = i === 0 ? 'ltr' : 'rtl';
      heading.id = 'st-statement-' + i; row.appendChild(heading);
      var group = document.createElement('div');
      group.setAttribute('role', 'group'); group.setAttribute('aria-labelledby', heading.id);
      group.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:6px';
      var rowButtons = [];
      names.forEach(function (name, j) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = name;
        b.id = 'st-evidence-' + i + '-' + j;
        tuneButton(b, item.label + ': ' + name); b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          if (locked) return;
          picks[i] = j;
          rowButtons.forEach(function (node, k) {
            node.setAttribute('aria-pressed', String(k === j));
            node.style.fontWeight = k === j ? '800' : '400';
          });
          ctx.note(j === item.correct ? item.reason : 'בדוק שוב: ' + item.reason, j === item.correct ? 'good' : undefined);
          ctx.sfx(j === item.correct ? 'correct' : 'error');
        });
        rowButtons.push(b); group.appendChild(b);
      });
      row.appendChild(group); list.appendChild(row); rows.push(rowButtons);
    });
    function renderSketch() {
      ctx.el('st-evidence-triangle').setAttribute('points', sketchX + ',85 70,265 330,265');
      ctx.el('st-sketch-a').setAttribute('x', sketchX);
      ctx.el('st-fact-ab').setAttribute('x', (sketchX + 70) / 2 - 23); ctx.el('st-fact-ab').setAttribute('y', 172);
      ctx.el('st-fact-ab').textContent = 'AB = 7';
      ctx.el('st-fact-ac').setAttribute('x', (sketchX + 330) / 2 + 23); ctx.el('st-fact-ac').setAttribute('y', 195);
      ctx.el('st-fact-ac').textContent = 'AC = 7';
      handle.setAttribute('transform', 'translate(' + sketchX + ' 85)');
      handle.setAttribute('aria-valuenow', String(sketchX));
      handle.setAttribute('aria-valuetext', 'מיקום A בשרטוט ' + sketchX + '; לא לפי קנה מידה. עדיין AB = AC = 7, BC = 10');
      box.querySelector('[data-st-value]').textContent = String(sketchX);
      box.querySelector('[data-st-status]').textContent = moved ? 'המראה השתנה. הנתונים לא השתנו. מיין את שלוש הטענות.' : 'הזז את A פעם אחת לפחות. אחר כך מיין את שלוש הטענות לפי הנתונים.';
      ctx.caption('נתונים קבועים: ' + m('AB = AC = 7 · BC = 10') + '. השרטוט אינו לפי קנה מידה.');
    }
    function checkEvidence() {
      if (locked) return;
      if (!moved) { ctx.note('שנה תחילה את המראה בגרירה, בכפתורים או בחיצים. האורכים הנתונים נשארים קבועים.'); return; }
      var complete = statements.every(function (item, i) { return picks[i] === item.correct; });
      if (!complete) { ctx.note('מיין את כל שלוש הטענות: שוויון האורכים הוא נתון, שווה־שוקיים הוא מסקנה, וזווית ישרה אינה נובעת מהנתונים.'); return; }
      locked = true;
      success(ctx, 'כל הסיווגים נכונים. הנתון הוא ' + m('AB = AC = 7') + ', ולכן המסקנה היא שווה־שוקיים. אפילו כשהציור נראה ישר־זווית, אין להסיק זאת מהשרטוט שאינו לפי קנה מידה.');
    }
    tuneButton(ctx.button('בדוק את שלושת הסיווגים', checkEvidence, { id: 'st-evidence-check' }));
    connect(ctx, handle, box, {
      get: function () { return sketchX; }, step: 10, min: 70, max: 330,
      change: function (v) {
        if (locked) return;
        var next = clamp(Math.round(v / 10) * 10, 70, 330);
        if (next !== sketchX) moved = true;
        sketchX = next; renderSketch();
      },
      project: function (x) { return x; }, check: checkEvidence
    });
    ctx.note('גרור את A או הזז בכפתורים ובחיצים. המידות הכתובות הן הנתונים; אל תמדוד מהציור. Tab מגיע לכפתורי הסיווג, Enter ורווח בוחרים ובודקים.');
    renderSketch();
  }

  var steps = [
    {
      mode: 'intro', tA: 'משולשים מיוחדים — חוזרים עם אליהו',
      sub: 'כיתה ט׳: חוזרים למיון לפי צלעות ולפי זוויות, ומפרידים בין נתון למסקנה.',
      tip: 'שלום, אני אליהו. משולש יכול להיות גם שווה־שוקיים וגם ישר־זווית: אלה שתי דרכי מיון שונות.',
      eq: m('α + β + γ = 180°'),
      note: 'לפי צלעות: שונה־צלעות, שווה־שוקיים או שווה־צלעות. לפי זוויות: חד־זוויות, ישר־זווית או קהה־זווית. נבחר את שם הצלעות המדויק ביותר: שווה־צלעות כשכל השלוש שוות, אף שהוא גם מקרה של שווה־שוקיים.',
      cue: 'ממיינים לפי נתונים, לא לפי מראה', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'שני צירי מיון במשולש אחד',
      sub: 'בנה שני ניצבים שווים. גרור את C, השתמש בכפתורי פלוס ומינוס או בחיצים; בחר מיון בכפתור עם Enter או רווח.',
      tip: 'זווית A מסומנת כישרה, ו־AB באורך 6. שנה את AC ל־6 ואז בחר שם לפי צלעות וגם לפי זוויות.',
      cue: 'AC = 6, ואז בחר מיון מתאים', cueDone: 'שווה־שוקיים וגם ישר־זווית. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש ישר־זווית ב־A עם ניצב AB באורך שש וניצב AC משתנה בין שלוש לשמונה; קודקוד C הוא ידית נגישה. כש־AC שווה שש מופיעים סימני שוויון.',
      nudge: { target: 'legControls', text: 'גרירה, כפתורים או חיצים משנים את הניצב. שני ניצבים שווים נותנים מיון לפי צלעות, וסימון 90 מעלות נותן מיון לפי זוויות.' },
      setup: legsScene
    },
    {
      mode: 'quiz', tA: 'מיון לפי אורכי הצלעות',
      sub: 'נתון משולש שאורכי צלעותיו ' + m('8, 8, 5') + ' ס״מ. מהו המיון המדויק ביותר לפי צלעות?',
      tip: 'ספור כמה צלעות שוות. כאן יש זוג שווה, אבל הצלע השלישית שונה.', btn: 'המשך ←',
      win: 'נכון. בדיוק שתי צלעות שוות, ולכן המשולש שווה־שוקיים ולא שווה־צלעות.',
      wrongSay: 'התבסס על שלושת האורכים, לא על ציור או על שם שנשמע מיוחד.',
      opts: [
        { t: 'שונה־צלעות', f: 'שונה־צלעות דורש שכל שלוש הצלעות יהיו שונות. כאן שתי צלעות באורך 8 ס״מ.' },
        { t: 'שווה־צלעות', f: 'שווה־צלעות דורש שלושה אורכים שווים. כאן הצלע 5 שונה מהצלעות 8.' },
        { t: 'שווה־שוקיים', c: true, f: 'נכון: ' + m('8 = 8 ≠ 5') + '. שתי צלעות שוות והשלישית שונה, לכן זהו השם המדויק.' },
        { t: 'אי אפשר לבנות משולש כזה', f: 'אפשר: ' + m('8 + 8 > 5') + ' וגם ' + m('8 + 5 > 8') + '. סכום כל זוג צלעות גדול מהשלישית.' }
      ],
      hints: ['משווים אורכים, לא זוויות: האם יש זוג אורכים שווה?', 'שווה־שוקיים דורש לפחות שתי צלעות שוות; שווה־צלעות דורש שכל שלוש הצלעות שוות.']
    },
    {
      mode: 'scene', tA: 'סורק זוויות — שלושה סוגים',
      sub: 'גרור את A למעלה ולמטה, או השתמש בכפתורים ובחיצים. בקר בשלושת הסוגים, חזור ל־A = 90°, ואז בדוק בכפתור או Enter או רווח.',
      tip: 'B קבועה ב־40 מעלות, ו־C משלימה את הסכום ל־180. נסה A = 90° ואז A = 100°; לבסוף חזור ל־90°.',
      cue: 'חד־זוויות, ישר־זווית, קהה־זווית — ואז חזור ל־90°', cueDone: 'שלושת הסוגים זוהו והסכום נשמר. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שבו זווית B קבועה בארבעים מעלות; ידית בקודקוד A משנה את זווית A בין חמישים למאה ועשר, וזווית C והשרטוט מתעדכנים לפי סכום מאה ושמונים.',
      nudge: { target: 'angleControls', text: 'השווה את הגדולה מכל שלוש הזוויות ל־90 מעלות. בקר ב־90 וב־100, וחזור ל־90. אפשר בגרירה, בכפתורים או בחיצים.' },
      setup: angleScanScene
    },
    {
      mode: 'quiz', tA: 'הזווית החסרה קובעת את המיון',
      sub: 'במשולש נתונות שתי זוויות: ' + m('35°') + ' ו־' + m('55°') + '. מה הזווית השלישית ומה המיון לפי זוויות?',
      tip: 'חבר את שתי הזוויות הנתונות והחסר את הסכום מ־180 מעלות.', btn: 'המשך ←',
      win: 'נכון: 35 ועוד 55 הן 90, והזווית שנותרה היא 90. המשולש ישר־זווית.',
      wrongSay: 'חיסור משלים ל־180 מעלות, לא ל־90. אחר כך קבע מיון לפי הגדולה בזוויות.',
      opts: [
        { t: m('90°') + ' — ישר־זווית', c: true, f: m('180° − (35° + 55°) = 90°') + '. יש זווית ישרה, ולכן המיון הוא ישר־זווית.' },
        { t: m('0°') + ' — חד־זוויות', f: 'חיסרת מ־90 במקום מ־180. זווית אפס גם אינה זווית פנימית במשולש לא מנוון.' },
        { t: m('145°') + ' — קהה־זווית', f: 'חיסרת רק 35 מעלות והתעלמת מ־55. שלוש הזוויות האלה היו מסתכמות ב־235 מעלות, לא ב־180.' },
        { t: m('90°') + ' — חד־זוויות', f: 'החישוב נכון, אבל המיון לא. חד־זוויות דורש שכל שלוש הזוויות קטנות ממש מ־90 מעלות.' }
      ],
      hints: ['סכום הזוויות הנתונות הוא ' + m('35° + 55° = 90°') + '.', 'הזווית החסרה היא ' + m('180° − 90°') + '. זווית של 90 מעלות אינה חדה.']
    },
    {
      mode: 'scene', tA: 'הציור משתנה — הנתון לא',
      sub: 'גרור את A לצדדים או השתמש בכפתורים ובחיצים. מיין שלוש טענות בכפתורים; Tab, Enter ורווח מפעילים את הסיווג ואת הבדיקה.',
      tip: 'השרטוט אינו לפי קנה מידה. AB ו־AC נתונות באורך 7, ו־BC באורך 10; הזז את A ושאל מה באמת נתון ומה נובע ממנו.',
      cue: 'שנה את המראה ואז מיין: נתון, מסקנה, לא נובע', cueDone: 'הטענות מוינו לפי נתונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שרטוט משולש שאינו לפי קנה מידה, עם AB ו־AC באורך שבע ו־BC באורך עשר. מיקום A משנה רק את מראה ההמחשה, לא את הנתונים הכתובים.',
      nudge: { target: 'evidenceControls', text: 'הזז את A פעם אחת בגרירה, בכפתורים או בחיצים. המידות לא משתנות: הן הנתונים. אחר כך סווג את שלוש הטענות ובדוק.' },
      setup: evidenceScene
    },
    {
      mode: 'quiz', tA: 'מה נתון ומה מסקנה?',
      sub: 'במשולש ' + m('ABC') + ' נתון ' + m('AB = AC = 7') + ' ו־' + m('BC = 10') + '. השרטוט אינו לפי קנה מידה. איזו טענה מדויקת?',
      tip: 'נתון מופיע במפורש. מסקנה דורשת קשר הגיוני לנתון; לא מחליפים ביניהם.', btn: 'המשך ←',
      win: 'נכון. שוויון האורכים הוא הנתון; שווה־שוקיים הוא מסקנה לפי הגדרת המשולש.',
      wrongSay: 'חפש מה נכתב במפורש ומה ניתן להסיק ממנו בלי להסתמך על מראה השרטוט.',
      opts: [
        { t: 'שווה־שוקיים הוא הנתון; שוויון AB ו־AC הוא המסקנה', f: 'במשימה זו הסדר הפוך: נתונו שני האורכים 7, ומהם מסיקים שווה־שוקיים. אין להפוך נתון ומסקנה.' },
        { t: 'כל שלוש הצלעות שוות, כי שתיים מהן שוות', f: 'שתי צלעות שוות אינן הופכות את השלישית לשווה. כאן ' + m('BC = 10 ≠ 7') + ', ולכן המשולש אינו שווה־צלעות.' },
        { t: 'המשולש ישר־זווית, כי כך הוא נראה בציור', f: 'השרטוט אינו לפי קנה מידה, ואין בו נתון של זווית ישרה. מראה בלבד אינו מצדיק מיון ישר־זווית.' },
        { t: 'AB ו־AC שוות הוא נתון; שווה־שוקיים הוא מסקנה', c: true, f: 'נכון: האורכים ' + m('AB = AC = 7') + ' מופיעים במפורש. לפחות שתי צלעות שוות נותנות שווה־שוקיים לפי ההגדרה.' }
      ],
      hints: ['איזה מידע כתוב במפורש במשפט הפותח?', 'שם המשולש לפי צלעות נקבע משוויון אורכים. הצלע השלישית כאן שונה, ולכן אין שווה־צלעות.']
    },
    {
      mode: 'quiz', tA: 'שלוש זוויות שוות — שני מיונים',
      sub: 'במשולש לא מנוון נתון ' + m('∠A = ∠B = ∠C') + '. מהו המיון המדויק ביותר לפי צלעות ולפי זוויות?',
      tip: 'שלוש זוויות שוות שסכומן 180 הן 60 כל אחת. מול זוויות שוות במשולש נמצאות צלעות שוות.', btn: 'לסיכום ←',
      win: 'נכון. כל זווית 60 מעלות, וכל הצלעות שוות; לכן שווה־צלעות וחד־זוויות.',
      wrongSay: 'צריך להשתמש גם בסכום 180 וגם בקשר בין זוויות שוות לצלעות שמולן. בחר את השם המדויק ביותר.',
      opts: [
        { t: 'שווה־צלעות וגם ישר־זווית', f: 'שלוש זוויות שוות נותנות ' + m('180° ÷ 3 = 60°') + ' לכל אחת, לא 90. לכן אין זווית ישרה.' },
        { t: 'שווה־צלעות וגם חד־זוויות', c: true, f: 'כל זווית היא ' + m('60° < 90°') + ', לכן כולן חדות. מול שלוש הזוויות השוות נמצאות שלוש צלעות שוות, לכן שווה־צלעות.' },
        { t: 'שווה־שוקיים וגם קהה־זווית', f: 'שווה־שוקיים אמנם כולל גם שווה־צלעות, אך אינו השם המדויק ביותר כאן; בנוסף אף זווית של 60 מעלות אינה קהה.' },
        { t: 'שונה־צלעות וגם חד־זוויות', f: 'המיון לפי זוויות נכון, אך המיון לפי צלעות שגוי: מול זוויות שוות במשולש נמצאות צלעות שוות.' }
      ],
      hints: ['חלק את סכום 180 המעלות בין שלוש זוויות שוות.', 'כל אחת 60 מעלות ולכן חדה; שוויון כל הזוויות גורר שוויון כל הצלעות שמולן.']
    },
    {
      mode: 'finish', tA: 'חזרת למיין משולשים לפי נתונים',
      sub: 'צלעות וזוויות הן שני צירי מיון; חישוב והגדרה מצדיקים מסקנה, ציור לא מדוד אינו מצדיק אותה.',
      tip: 'כל הכבוד. זיהית משולש לפי צלעות ולפי זוויות, חישבת את הזווית החסרה, והפרדת בין נתון למסקנה.',
      cue: 'אפשר לשחק שוב ולבדוק את הסיווגים', btn: 'שחק שוב ↻',
      finalLead: 'בכל משולש לא מנוון:',
      formula: m('α + β + γ = 180°') + ' · חד־זוויות: כל שלוש הזוויות חדות; ישר־זווית: זווית אחת ישרה; קהה־זווית: זווית אחת קהה. מיון לפי צלעות נקבע מהאורכים, לא מהציור.'
    }
  ];

  window.NoamGame.boot({
    slug: 'special-triangles-review-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'מיון לפי אורכי צלעות', math: '8 = 8 ≠ 5' },
      { step: 4, name: 'סכום זוויות ומיון לפי זוויות', math: '35° + 55° + 90° = 180°' },
      { step: 6, name: 'הבחנה בין נתון למסקנה', math: 'AB = AC = 7' },
      { step: 7, name: 'שילוב מיון לפי צלעות וזוויות', math: '180° ÷ 3 = 60°' }
    ]
  });
}());
