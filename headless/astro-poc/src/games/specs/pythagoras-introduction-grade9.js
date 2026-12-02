/** נושא 24: היכרות וחישוב ישיר; ללא הוכחת שטחים או שימושים במציאות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var W = 402, H = 350;
  var GOOD = '#1d7a46';
  var SIDES = ['AB', 'BC', 'AC'];

  function clamp(n, low, high) { return Math.max(low, Math.min(high, Math.round(n))); }
  function label(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 19) + '" fill="' + (colour || P.ink) + '">' + value + '</text>';
  }
  function heb(x, y, value) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="700" font-size="14" fill="' + P.ink + '">' + value + '</text>';
  }
  function line(id, a, b, colour, dashed) {
    return '<line id="' + id + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y
      + '" stroke="' + (colour || P.ink) + '" stroke-width="3.5" stroke-linecap="round"' + (dashed ? ' stroke-dasharray="7 6"' : '') + '/>';
  }
  function midpoint(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function markRight(v, u, w) {
    var d1 = Math.hypot(u.x - v.x, u.y - v.y), d2 = Math.hypot(w.x - v.x, w.y - v.y);
    var p = { x: v.x + 17 * (u.x - v.x) / d1, y: v.y + 17 * (u.y - v.y) / d1 };
    var q = { x: v.x + 17 * (w.x - v.x) / d2, y: v.y + 17 * (w.y - v.y) / d2 };
    return '<path d="M' + p.x + ' ' + p.y + ' L' + (p.x + q.x - v.x) + ' ' + (p.y + q.y - v.y) + ' L' + q.x + ' ' + q.y + '" fill="none" stroke="' + P.ink + '" stroke-width="2.4"/>';
  }
  function handleMarkup(id, name, min, max, value) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + name + '" aria-valuemin="' + min + '" aria-valuemax="' + max
      + '" aria-valuenow="' + value + '" aria-valuetext="מוכן להזזה" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="py-focus" r="17" fill="none" stroke="transparent" stroke-width="4"/>'
      + '<circle r="10" fill="' + P.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function accessStyle() {
    return '<style>#sceneSvg [role="slider"]:focus-visible{outline:none}#sceneSvg [role="slider"]:focus-visible .py-focus{stroke:#b45309;stroke-width:5}#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}</style>';
  }
  function sceneButton(ctx, id, text, action, ghost) {
    var node = ctx.button(text, action, { id: id, ghost: !!ghost });
    node.setAttribute('tabindex', '0');
    node.setAttribute('aria-label', text);
    node.style.minWidth = '44px';
    node.style.minHeight = '48px';
    node.style.maxWidth = '100%';
    ctx.register(id, node);
    return node;
  }
  function keyboardSlider(node, move, confirm, min, max) {
    node.addEventListener('keydown', function (ev) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
      if (delta) { ev.preventDefault(); move(Number(node.getAttribute('aria-valuenow')) + delta); }
      else if (ev.key === 'Home') { ev.preventDefault(); move(min); }
      else if (ev.key === 'End') { ev.preventDefault(); move(max); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); confirm(); }
    });
  }
  function complete(ctx, message) {
    // Unlock synchronously; neither celebration nor the mascot's speech is a gate.
    ctx.note(message, 'good');
    ctx.solved();
    ctx.sfx('correct');
    ctx.say('יפה! בחרת צלע ופעולה לפי הנתונים, לא לפי כיוון השרטוט.', { mood: 'happy' });
  }

  function identifyScene(ctx) {
    var round = 0, picked = 0, done = false;
    var cases = [
      { A: { x: 80, y: 75 }, B: { x: 80, y: 235 }, C: { x: 310, y: 235 }, right: 'B', correct: 2, legs: 'AB, BC' },
      { A: { x: 310, y: 85 }, B: { x: 80, y: 245 }, C: { x: 80, y: 85 }, right: 'C', correct: 0, legs: 'AC, BC' }
    ];
    var controls = ctx.extra('<div class="sceneStrip"><b data-round role="status" aria-live="polite">שרטוט 1 מתוך 2</b><div>גררו את הסמן הכחול אל צלע, או בחרו בכפתורי הצלעות. במקלדת: Tab לידית, חיצים לבחירה, Enter או Space לבדיקה.</div></div>');
    ctx.svg.setAttribute('role', 'group');
    ctx.draw(accessStyle() + '<g id="pyTriangle"></g>' + handleMarkup('pySideHandle', 'סמן צלע; חיצים בוחרים ו־Enter או Space בודקים', 0, 2, picked));
    var handle = ctx.el('pySideHandle');
    var buttons = SIDES.map(function (side, i) {
      return sceneButton(ctx, 'py-side-' + i, 'בחרו צלע ' + side, function () { choose(i); }, true);
    });
    sceneButton(ctx, 'py-side-check', 'בדקו: האם זו הצלע שמול הזווית הישרה?', check);

    function sidePoints() {
      var item = cases[round];
      return [midpoint(item.A, item.B), midpoint(item.B, item.C), midpoint(item.A, item.C)];
    }
    function render() {
      var item = cases[round];
      var others = ['A', 'B', 'C'].filter(function (name) { return name !== item.right; });
      var shape = '<path d="M' + item.A.x + ' ' + item.A.y + ' L' + item.B.x + ' ' + item.B.y + ' L' + item.C.x + ' ' + item.C.y + ' Z" fill="' + P.soft + '" fill-opacity=".6"/>';
      [['A', 'B'], ['B', 'C'], ['A', 'C']].forEach(function (names, i) {
        shape += line('py-edge-' + i, item[names[0]], item[names[1]], i === picked ? P.main : P.ink);
      });
      shape += markRight(item[item.right], item[others[0]], item[others[1]]);
      ['A', 'B', 'C'].forEach(function (name) {
        var v = item[name];
        shape += label(v.x + (v.x < 200 ? -22 : 22), v.y + (v.y < 150 ? -20 : 26), name, 20);
      });
      shape += heb(201, 303, 'הסימון הריבועי מציין זווית ישרה') + label(201, 329, '∠' + item.right + ' = 90°', 20);
      ctx.el('pyTriangle').innerHTML = shape;
      var at = sidePoints()[picked];
      handle.setAttribute('transform', 'translate(' + at.x + ' ' + at.y + ')');
      handle.setAttribute('aria-valuenow', String(picked));
      handle.setAttribute('aria-valuetext', 'שרטוט ' + (round + 1) + '; צלע ' + SIDES[picked] + '; הזווית ב־' + item.right + ' ישרה');
      buttons.forEach(function (button, i) { button.setAttribute('aria-pressed', String(picked === i)); });
      controls.querySelector('[data-round]').textContent = 'שרטוט ' + (round + 1) + ' מתוך 2';
      ctx.svg.setAttribute('aria-label', 'משולש ABC; זווית ' + item.right + ' ישרה; הסמן בוחר את ' + SIDES[picked]);
      ctx.caption('נתון: ' + m('∠' + item.right + ' = 90°') + '. סמנו את היתר.');
    }
    function choose(value) {
      if (done) return;
      picked = clamp(value, 0, 2);
      render();
      ctx.note('נבחרה הצלע ' + m(SIDES[picked]) + '. בדקו אם היא מול הזווית הישרה, ולא נוגעת בקודקוד שלה.');
    }
    function check() {
      if (done) return;
      var item = cases[round];
      if (picked !== item.correct) {
        ctx.sfx('error');
        ctx.note('הצלע ' + m(SIDES[picked]) + ' נוגעת בקודקוד ' + m(item.right) + ', שבו הזווית ישרה; לכן היא ניצב, לא יתר.');
        return;
      }
      if (round === 0) {
        round = 1; picked = 1;
        render();
        ctx.note('נכון: בשרטוט הראשון היתר הוא ' + m('AC') + ' והניצבים הם ' + m('AB, BC') + '. עכשיו המשולש פונה אחרת והזווית הישרה ב־' + m('C') + '; זהו שרטוט חדש.');
        ctx.sfx('correct');
      } else {
        done = true;
        complete(ctx, 'נכון: כאשר ' + m('∠C = 90°') + ', היתר הוא ' + m('AB') + ' והניצבים הם ' + m('AC, BC') + '. הכיוון השתנה; ההגדרה לא השתנתה.');
      }
    }
    keyboardSlider(handle, choose, check, 0, 2);
    ctx.drag(handle, {
      move: function (x, y) {
        var pts = sidePoints(), best = 0, distance = Infinity;
        pts.forEach(function (pt, i) {
          var d = Math.hypot(x - pt.x, y - pt.y);
          if (d < distance) { best = i; distance = d; }
        });
        choose(best);
      },
      end: check
    });
    render();
    ctx.note('בשרטוט הראשון הזווית ב־' + m('B') + ' ישרה. מצאו את הצלע שאינה נוגעת ב־' + m('B') + '.');
  }

  function hypotenuseScene(ctx) {
    var guess = 9, done = false;
    var A = { x: 70, y: 215 }, B = { x: 70, y: 115 }, C = { x: 310, y: 215 };
    // Units are 20 SVG units per length unit: the actual legs are 5 and 12.
    ctx.svg.setAttribute('role', 'group');
    ctx.extra('<div class="sceneStrip"><b>אומדן היתר במשולש ישר־זווית</b><div>גררו את קצה הקטע הכחול, או השתמשו בכפתורי הקטנה והגדלה. במקלדת: Tab לידית, חיצים לשינוי, Enter או Space לבדיקה. הקטע הכחול הוא אומדן, לא צלע נוספת.</div></div>');
    ctx.draw(accessStyle() + '<path d="M70 115 L70 215 L310 215 Z" fill="' + P.soft + '" fill-opacity=".55"/>'
      + line('py-leg-a', A, B) + line('py-leg-b', A, C) + line('py-true-hyp', B, C, P.ink, true)
      + markRight(A, B, C) + line('py-estimate', B, C, P.main)
      + label(50, 238, 'A') + label(50, 100, 'B') + label(330, 238, 'C')
      + label(39, 169, '5', 22) + label(190, 245, '12', 22)
      + label(201, 32, '5² + 12² = 25 + 144 = 169', 18)
      + '<text id="py-hyp-equation" x="201" y="302" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="21"></text>'
      + heb(201, 331, 'אורך היתר הוא השורש החיובי של סכום הריבועים')
      + handleMarkup('pyHypHandle', 'אומדן אורך היתר; חיצים לשינוי ו־Enter או Space לבדיקה', 7, 15, guess));
    var handle = ctx.el('pyHypHandle');
    sceneButton(ctx, 'py-hyp-minus', 'הקטינו את אומדן היתר באחת', function () { setGuess(guess - 1); }, true);
    sceneButton(ctx, 'py-hyp-plus', 'הגדילו את אומדן היתר באחת', function () { setGuess(guess + 1); }, true);
    sceneButton(ctx, 'py-hyp-check', 'בדקו את אורך היתר', check);
    function render() {
      var end = { x: B.x + (C.x - B.x) * guess / 13, y: B.y + (C.y - B.y) * guess / 13 };
      ctx.el('py-estimate').setAttribute('x2', end.x);
      ctx.el('py-estimate').setAttribute('y2', end.y);
      handle.setAttribute('transform', 'translate(' + end.x + ' ' + end.y + ')');
      handle.setAttribute('aria-valuenow', String(guess));
      handle.setAttribute('aria-valuetext', 'אומדן היתר ' + guess + '; ריבועו ' + (guess * guess) + '; סכום ריבועי הניצבים 169');
      ctx.el('py-hyp-equation').textContent = 'c = ' + guess + '  ·  c² = ' + (guess * guess);
      ctx.svg.setAttribute('aria-label', 'משולש ישר־זווית ב־A, ניצבים 5 ו־12; אומדן היתר הכחול ' + guess + ', והיתר הממשי מקווקו');
      ctx.caption('היעד: ' + m('c² = 169') + '. האומדן: ' + m('c = ' + guess) + '.');
    }
    function setGuess(value) {
      if (done) return;
      guess = clamp(value, 7, 15); render();
      ctx.note('ריבוע האומדן הוא ' + m(String(guess * guess)) + '. השוו ל־' + m('169') + ', ואז בדקו.');
    }
    function check() {
      if (done) return;
      if (guess * guess === 5 * 5 + 12 * 12) {
        done = true;
        ctx.el('py-estimate').setAttribute('stroke', GOOD);
        complete(ctx, 'נכון: במשולש ישר־זווית, ' + m('c² = 5² + 12² = 169') + '. לכן אורך היתר ' + m('c = √169 = 13') + '. הקצה הכחול מגיע ל־' + m('C') + '.');
      } else {
        ctx.sfx('error');
        ctx.note('האומדן ' + m(String(guess)) + ' נותן ' + m('c² = ' + (guess * guess)) + ', וזה ' + (guess * guess < 169 ? 'קטן' : 'גדול') + ' מ־' + m('169') + '. צריך לחבר ריבועים, ואז לקחת שורש חיובי.');
      }
    }
    keyboardSlider(handle, setGuess, check, 7, 15);
    ctx.drag(handle, {
      move: function (x, y) {
        var vx = C.x - B.x, vy = C.y - B.y;
        setGuess(((x - B.x) * vx + (y - B.y) * vy) / (vx * vx + vy * vy) * 13);
      },
      end: check
    });
    render();
    ctx.note('נתון משולש ישר־זווית ב־' + m('A') + ' וניצבים באורכים ' + m('5, 12') + '. אורך היתר אינו סכום האורכים; חפשו מספר חיובי שריבועו ' + m('169') + '.');
  }

  function legScene(ctx) {
    var guess = 10, done = false;
    var A = { x: 60, y: 250 }, B = { x: 60, y: 130 }, target = { x: 285, y: 250 };
    // Units are 15 SVG units per length unit. Moving C preserves the right angle at A.
    ctx.svg.setAttribute('role', 'group');
    ctx.extra('<div class="sceneStrip"><b>ניסוי: ניצב ידוע 8, יתר מבוקש 17</b><div>גררו את C לאורך הניצב האופקי, או השתמשו בכפתורי הקטנה והגדלה. במקלדת: Tab לידית, חיצים לשינוי, Enter או Space לבדיקה. היתר בניסוי משתנה; הקו המקווקו הוא היעד באורך 17.</div></div>');
    ctx.draw(accessStyle() + line('py-goal', B, target, P.ink, true)
      + '<path id="py-leg-triangle" fill="' + P.soft + '" fill-opacity=".55" stroke="' + P.main + '" stroke-width="3.5" stroke-linejoin="round"/>'
      + markRight(A, B, target) + label(40, 271, 'A') + label(40, 114, 'B')
      + label(29, 196, '8', 22) + label(236, 150, 'c = 17', 18)
      + '<text id="py-leg-label" x="190" y="280" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="20"></text>'
      + '<text id="py-leg-c-label" x="201" y="78" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="19"></text>'
      + '<text id="py-leg-check-label" x="201" y="321" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="19"></text>'
      + '<text id="py-c-vertex" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="20">C</text>'
      + label(201, 31, 'b² = 17² − 8² = 289 − 64', 18)
      + handleMarkup('pyLegHandle', 'הקודקוד C; שינוי הניצב האופקי בחיצים ובדיקה ב־Enter או Space', 10, 18, guess));
    var handle = ctx.el('pyLegHandle');
    sceneButton(ctx, 'py-leg-minus', 'הקטינו את הניצב האופקי באחת', function () { setGuess(guess - 1); }, true);
    sceneButton(ctx, 'py-leg-plus', 'הגדילו את הניצב האופקי באחת', function () { setGuess(guess + 1); }, true);
    sceneButton(ctx, 'py-leg-check', 'בדקו אם היתר בניסוי הוא 17', check);
    function render() {
      var C = { x: A.x + 15 * guess, y: A.y };
      var currentC = Math.sqrt(64 + guess * guess);
      var currentText = Number.isInteger(currentC) ? String(currentC) : '≈ ' + currentC.toFixed(2);
      ctx.el('py-leg-triangle').setAttribute('d', 'M' + A.x + ' ' + A.y + ' L' + B.x + ' ' + B.y + ' L' + C.x + ' ' + C.y + ' Z');
      handle.setAttribute('transform', 'translate(' + C.x + ' ' + C.y + ')');
      handle.setAttribute('aria-valuenow', String(guess));
      handle.setAttribute('aria-valuetext', 'הניצב האופקי ' + guess + '; סכום ריבועי הניצבים ' + (64 + guess * guess) + '; היעד 289');
      ctx.el('py-leg-label').setAttribute('x', (A.x + C.x) / 2);
      ctx.el('py-leg-label').textContent = 'b = ' + guess;
      ctx.el('py-leg-c-label').textContent = 'BC ' + (Number.isInteger(currentC) ? '= ' : '') + currentText;
      ctx.el('py-leg-check-label').textContent = '8² + ' + guess + '² = ' + (64 + guess * guess);
      ctx.el('py-c-vertex').setAttribute('x', C.x + 20);
      ctx.el('py-c-vertex').setAttribute('y', C.y + 28);
      ctx.svg.setAttribute('aria-label', 'ניסוי במשולש ישר־זווית ב־A, ניצב אנכי 8 וניצב אופקי ' + guess + '; היתר בניסוי ' + currentText + '; היעד המקווקו 17');
      ctx.caption('למציאת ניצב: ' + m('b² = c² − a²') + '. היעד הוא ' + m('b² = 225') + '.');
    }
    function setGuess(value) {
      if (done) return;
      guess = clamp(value, 10, 18); render();
      ctx.note('בניסוי: ' + m('8² + ' + guess + '² = ' + (64 + guess * guess)) + '. כדי שהיתר יהיה ' + m('17') + ', הסכום צריך להיות ' + m('17² = 289') + '.');
    }
    function check() {
      if (done) return;
      if (64 + guess * guess === 17 * 17) {
        done = true;
        ctx.el('py-leg-triangle').setAttribute('stroke', GOOD);
        complete(ctx, 'נכון: ' + m('b² = 17² − 8² = 225') + ', ולכן ' + m('b = √225 = 15') + '. הבדיקה: ' + m('8² + 15² = 17²') + '. אורך צלע חיובי; לא בוחרים שורש שלילי.');
      } else {
        ctx.sfx('error');
        ctx.note('הסכום ' + m(String(64 + guess * guess)) + ' ' + (64 + guess * guess < 289 ? 'קטן' : 'גדול') + ' מ־' + m('289') + '. מחסרים את ריבוע הניצב הידוע מריבוע היתר; לא מחסרים את האורכים עצמם.');
      }
    }
    keyboardSlider(handle, setGuess, check, 10, 18);
    ctx.drag(handle, { move: function (x) { setGuess((x - A.x) / 15); }, end: check });
    render();
    ctx.note('במשולש המבוקש הזווית ב־' + m('A') + ' ישרה, היתר ' + m('17') + ' והניצב הידוע ' + m('8') + '. הזזת הניצב בניסוי שומרת על הזווית הישרה; מצאו את האורך החיובי המתאים.');
  }

  function quizDrawing(ctx, names, lengths) {
    var A = { x: 85, y: 215 }, B = { x: 85, y: 65 }, C = { x: 285, y: 215 };
    ctx.svg.setAttribute('role', 'img');
    ctx.draw('<path d="M85 65 L85 215 L285 215 Z" fill="' + P.soft + '" stroke="' + P.ink + '" stroke-width="3"/>'
      + markRight(A, B, C) + label(63, 237, names[0]) + label(63, 48, names[1]) + label(308, 237, names[2])
      + (lengths ? label(55, 145, lengths[0]) + label(190, 245, lengths[1]) + label(220, 122, lengths[2]) : '')
      + label(201, 290, '∠' + names[0] + ' = 90°', 20));
    ctx.caption('השרטוט סכמטי; משתמשים בנתונים ובסימון הזווית הישרה.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'פיתגורס — מזהים ניצבים ויתר עם אליהו',
      sub: 'היכרות וחישוב ישיר במשולש ישר־זווית: קודם צלעות, אחר כך פעולה.',
      tip: 'שלום, אני אליהו. נזהה את היתר מול הזווית הישרה, ונבדיל בין חישוב יתר לחישוב ניצב.',
      emoji: '📐', eq: m('a² + b² = c²'),
      note: 'המשפט חל במשולש ישר־זווית: ' + m('a, b') + ' הם הניצבים, ו־' + m('c') + ' הוא היתר מול הזווית הישרה. לא מניחים זווית ישרה לפי מראה השרטוט.',
      cue: 'נזהה, נחשב ונבדוק', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'היתר אינו תמיד באותו כיוון',
      sub: 'שני שרטוטים עם סימון זווית ישרה. בחרו צלע בגרירה, בכפתורים או בחיצים; Enter או Space לבדיקה.',
      tip: 'שני הניצבים נוגעים בזווית הישרה. היתר הוא הצלע שמולה, ולכן אינו נוגע בקודקוד שלה.',
      aspect: [W, H], alt: 'שני שרטוטים עוקבים של משולש ABC; תחילה זווית B ישרה, ובהמשך זווית C ישרה. סמן נגיש עובר בין שלוש צלעות.',
      cue: 'זהו את היתר בשני השרטוטים', cueDone: 'היתר זוהה לפי הזווית הישרה בשני כיוונים', btn: 'המשך ←',
      nudge: { target: 'py-side-check', text: 'בחרו צלע שאינה נוגעת בקודקוד של הזווית הישרה, ואז בדקו.' }, setup: identifyScene
    },
    {
      mode: 'quiz', tA: 'האותיות השתנו — ההגדרה נשארה',
      sub: 'במשולש ' + m('PQR') + ' נתון ' + m('∠R = 90°') + '. איזו צלע היא היתר?',
      tip: 'היתר נמצא מול הזווית הישרה. חפשו צלע שאינה כוללת את האות R.',
      aspect: [W, 315], alt: 'משולש PQR עם סימון זווית ישרה ב־R. PQ נמצאת מול הזווית הישרה; PR ו־QR נוגעות בה.',
      setup: function (ctx) { quizDrawing(ctx, ['R', 'P', 'Q']); },
      btn: 'המשך ←', win: 'נכון. PQ היא היתר, כי היא מול הזווית הישרה ב־R.',
      wrongSay: 'הנתון הוא זווית ישרה ב־R. הצלעות הנוגעות ב־R הן הניצבים.',
      opts: [
        { t: m('PR'), f: 'הצלע PR נוגעת ב־R, שבו הזווית ישרה, ולכן היא ניצב ולא יתר.' },
        { t: m('PQ'), c: true, f: 'נכון: PQ מול הזווית הישרה ב־R. לכן PQ היא היתר, ו־PR ו־QR הם הניצבים.' },
        { t: m('QR'), f: 'הצלע QR נוגעת ב־R, שבו הזווית ישרה, ולכן גם היא ניצב.' },
        { t: 'אין יתר', f: 'נתון במפורש שהמשולש ישר־זווית ב־R, ולכן יש יתר: הצלע PQ שמול R.' }
      ],
      hints: ['אתרו את סימון הזווית הישרה ב־R.', 'שתי הצלעות הכוללות את R הן ניצבים; היתר אינו כולל את R.']
    },
    {
      mode: 'scene', tA: 'מחשבים יתר — מחברים ריבועים',
      sub: 'ניצבים 5 ו־12. גררו את אומדן היתר, שנו בכפתורים או בחיצים; בדקו בכפתור, Enter או Space.',
      tip: 'היתר חסר: מחברים את ריבועי הניצבים, ואז לוקחים את השורש החיובי. לא מחברים רק את האורכים.',
      aspect: [W, H], alt: 'משולש ישר־זווית ב־A עם ניצבים 5 ו־12. היתר האמיתי מקווקו; קצה קטע כחול זז לאורך כיוון היתר ומייצג אומדן אורך 7 עד 15.',
      cue: 'התאימו אומדן שריבועו 169 ובדקו', cueDone: 'היתר חושב ונבדק: 13', btn: 'המשך ←',
      nudge: { target: 'py-hyp-plus', text: 'הגדילו את האומדן עד שריבועו מתאים לסכום ריבועי הניצבים, ואז בדקו.' }, setup: hypotenuseScene
    },
    {
      mode: 'quiz', tA: 'ניצבים 7 ו־24 — מהו היתר?',
      sub: 'במשולש ישר־זווית אורכי הניצבים ' + m('7, 24') + ' ס״מ. מהו אורך היתר?',
      tip: 'הצלע המבוקשת היא היתר: מחברים ריבועים ולוקחים שורש חיובי.',
      btn: 'המשך ←', win: 'נכון. 49 ועוד 576 הם 625; השורש החיובי הוא 25 ס״מ.',
      wrongSay: 'היתר הוא שורש של סכום ריבועי הניצבים, לא סכום אורכיהם.',
      opts: [
        { t: m('31') + ' ס״מ', f: 'זהו סכום האורכים ' + m('7 + 24 = 31') + '. משפט פיתגורס מחבר את הריבועים, לא את האורכים.' },
        { t: m('625') + ' ס״מ', f: 'חישבת ' + m('c² = 7² + 24² = 625') + ', אבל זהו ריבוע האורך. צריך לקחת שורש כדי למצוא את c.' },
        { t: m('25') + ' ס״מ', c: true, f: 'נכון: ' + m('c² = 7² + 24² = 49 + 576 = 625') + '. מכיוון שאורך צלע חיובי, ' + m('c = √625 = 25') + ' ס״מ.' },
        { t: m('17') + ' ס״מ', f: 'זהו הפרש האורכים ' + m('24 − 7 = 17') + '. לחישוב היתר מחברים ריבועים; יתר חייב להיות ארוך מכל ניצב.' }
      ],
      hints: ['היתר חסר, לכן ' + m('c² = 7² + 24²') + '.', 'חשבו ' + m('49 + 576 = 625') + ', ואז קחו שורש חיובי.']
    },
    {
      mode: 'scene', tA: 'מחשבים ניצב — מחסרים ריבועים',
      sub: 'היתר המבוקש 17 והניצב הידוע 8. גררו את C, שנו בכפתורים או בחיצים; Enter או Space לבדיקה.',
      tip: 'הפעם ניצב חסר. מריבוע היתר מחסרים את ריבוע הניצב הידוע, ואז לוקחים שורש חיובי.',
      aspect: [W, H], alt: 'משולש ניסוי ישר־זווית ב־A עם ניצב אנכי 8. C זזה על קו אופקי, ומשנה את הניצב ואת היתר בניסוי. קו מקווקו מסמן את היתר המבוקש 17.',
      cue: 'מצאו ניצב שנותן יתר 17 ובדקו', cueDone: 'הניצב חושב ונבדק: 15', btn: 'המשך ←',
      nudge: { target: 'py-leg-plus', text: 'חפשו אורך שריבועו 225, ואז בדקו שהיתר בניסוי הוא 17.' }, setup: legScene
    },
    {
      mode: 'quiz', tA: 'יתר 26, ניצב 10 — מהו הניצב האחר?',
      sub: 'במשולש ישר־זווית היתר באורך ' + m('26') + ' ס״מ וניצב אחד באורך ' + m('10') + ' ס״מ. מצאו את הניצב השני.',
      tip: 'היתר כבר ידוע. הניצב החסר מתקבל מהפרש ריבועים ואחריו שורש חיובי.',
      btn: 'המשך ←', win: 'נכון. 676 פחות 100 הם 576; השורש החיובי הוא 24 ס״מ.',
      wrongSay: 'למציאת ניצב מחסרים ריבועים, לא אורכים; לא שוכחים את השורש.',
      opts: [
        { t: m('24') + ' ס״מ', c: true, f: 'נכון: ' + m('b² = 26² − 10² = 676 − 100 = 576') + ', ולכן ' + m('b = √576 = 24') + ' ס״מ. בדיקה: ' + m('10² + 24² = 26²') + '.' },
        { t: m('36') + ' ס״מ', f: 'חיברת אורכים: ' + m('26 + 10 = 36') + '. ניצב אינו סכום היתר והניצב; הוא גם קצר מהיתר.' },
        { t: m('16') + ' ס״מ', f: 'חיסרת את האורכים: ' + m('26 − 10 = 16') + '. צריך לחסר את הריבועים ואז לקחת שורש.' },
        { t: m('576') + ' ס״מ', f: 'זהו ריבוע הניצב: ' + m('b² = 576') + '. אורך הניצב הוא השורש החיובי, לא 576.' }
      ],
      hints: ['בודדו את ריבוע הניצב: ' + m('b² = 26² − 10²') + '.', 'ההפרש הוא ' + m('576') + '. איזה מספר חיובי בריבוע שווה ל־576?']
    },
    {
      mode: 'quiz', tA: 'איזו משוואה מתאימה לצלע החסרה?',
      sub: 'במשולש ' + m('ABC') + ' נתון ' + m('∠B = 90°, AC = 15, AB = 9') + '. איזו משוואה נכונה למציאת ' + m('BC') + '?',
      tip: 'AC היא היתר, מפני שהיא מול הזווית הישרה ב־B. BC הוא ניצב, ולכן מחסרים ריבועים.',
      aspect: [W, 315], alt: 'משולש ABC עם זווית ישרה ב־B, AB באורך 9, AC יתר באורך 15, ו־BC חסר. השרטוט סכמטי.',
      setup: function (ctx) { quizDrawing(ctx, ['B', 'A', 'C'], ['9', 'BC = ?', '15']); },
      btn: 'לסיכום ←', win: 'נכון. זיהית את AC כיתר ובנית משוואת חיסור ריבועים למציאת BC.',
      wrongSay: 'קודם מזהים את היתר לפי הזווית הישרה ב־B. היתר AC נשאר לבד במשפט פיתגורס.',
      opts: [
        { t: m('BC² = 15² + 9²'), f: 'זו משוואת חיבור למציאת יתר, אבל BC הוא ניצב. AC הוא היתר, לכן צריך לחסר את ריבוע AB מריבוע AC.' },
        { t: m('15 = 9 + BC'), f: 'חיבור אורכי הצלעות אינו משפט פיתגורס. במשולש ישר־זווית הקשר הוא בין ריבועי האורכים.' },
        { t: m('9² = 15² + BC²'), f: 'המשוואה מציבה את AB כיתר, אך AB נוגעת בזווית הישרה ב־B ולכן היא ניצב. היתר הוא AC, באורך 15.' },
        { t: m('BC² = 15² − 9²'), c: true, f: 'נכון: ' + m('AB² + BC² = AC²') + ', כי ' + m('∠B = 90°') + '. לכן ' + m('BC² = 225 − 81 = 144') + ' ו־' + m('BC = 12') + ', השורש החיובי.' }
      ],
      hints: ['זווית B ישרה, לכן הצלע שאינה כוללת B היא היתר: AC.', 'הציבו ' + m('9² + BC² = 15²') + ' ובודדו את ריבוע הצלע החסרה.']
    },
    {
      mode: 'finish', tA: 'מזהים צלע — בוחרים פעולה — בודקים',
      sub: 'במשולש ישר־זווית בלבד: a ו־b ניצבים, c היתר. יתר חסר: חיבור ריבועים; ניצב חסר: חיסור ריבועים. בסוף שורש חיובי.',
      tip: 'כל הכבוד! זיהית את היתר גם כשהשרטוט פונה אחרת, וחישבת צלע חסרה בלי לבלבל בין אורך לריבועו.',
      cue: 'אפשר לשחק שוב ולתרגל את הזיהוי', btn: 'שחקו שוב ↻', finalLead: 'כאשר a ו־b ניצבים ו־c יתר במשולש ישר־זווית:',
      formula: m('c² = a² + b²') + ' · ' + m('b² = c² − a²')
    }
  ];

  window.NoamGame.boot({
    slug: 'pythagoras-introduction-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'זיהוי היתר מול הזווית הישרה', math: '∠R = 90° ⇒ PQ' },
      { step: 4, name: 'חישוב יתר בחיבור ריבועים', math: '√(7² + 24²) = 25' },
      { step: 6, name: 'חישוב ניצב בחיסור ריבועים', math: '√(26² − 10²) = 24' },
      { step: 7, name: 'בניית משוואה לפי תפקידי הצלעות', math: 'BC² = 15² − 9²' }
    ]
  });
}());
