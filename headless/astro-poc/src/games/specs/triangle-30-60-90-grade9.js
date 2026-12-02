/** נושא 37: משולש 30–60–90; דף לימוד /triangle-30-60-90-grade-9. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330, GOOD = '#1d7a46', WARM = '#b45309';
  var ROOT = Math.sqrt(3);

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function label(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 17) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function approx(n) { return n.toFixed(2); }
  function baseDrawing() {
    return '<style>#t3090Handle:focus-visible{outline:none}#t3090Handle:focus-visible .focusRing{stroke:#b45309;stroke-width:6;fill:#fff;fill-opacity:.3}</style>'
      + '<path id="triangleBody" fill="' + PAL.soft + '" fill-opacity=".65" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<path id="rightAngle" fill="none" stroke="' + PAL.ink + '" stroke-width="2.5"/>'
      + '<line id="shortSide" stroke="' + PAL.main + '" stroke-width="5"/>'
      + '<line id="longSide" stroke="' + WARM + '" stroke-width="5"/>'
      + '<line id="hypSide" stroke="' + GOOD + '" stroke-width="5"/>'
      + label(201, 24, '', 17) .replace('<text ', '<text id="targetText" ')
      + label(0, 0, 'A', 16).replace('<text ', '<text id="pointA" ')
      + label(0, 0, 'B', 16).replace('<text ', '<text id="pointB" ')
      + label(0, 0, 'C', 16).replace('<text ', '<text id="pointC" ')
      + label(0, 0, '', 16, PAL.main).replace('<text ', '<text id="shortText" ')
      + label(0, 0, '', 16, WARM).replace('<text ', '<text id="longText" ')
      + label(0, 0, '', 16, GOOD).replace('<text ', '<text id="hypText" ')
      + label(0, 0, '', 15).replace('<text ', '<text id="angleB" ')
      + label(0, 0, '', 15).replace('<text ', '<text id="angleC" ')
      + '<g id="t3090Handle" tabindex="0" role="slider" aria-label="ידית המשולש" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" aria-valuetext="מוכן לשינוי" style="cursor:grab">'
      + '<circle class="focusRing" r="40" fill="transparent" stroke="transparent"/><circle r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function moveLabel(ctx, id, x, y, value) {
    var node = ctx.el(id);
    node.setAttribute('x', x); node.setAttribute('y', y);
    node.textContent = value;
  }
  function line(ctx, id, p, q) {
    var node = ctx.el(id);
    node.setAttribute('x1', p.x); node.setAttribute('y1', p.y);
    node.setAttribute('x2', q.x); node.setAttribute('y2', q.y);
  }
  // The three scenes share controls, not a generic choice-card mechanism.
  // Each model supplies its own coordinates, quantities, drag projection and proof.
  function triangleLab(ctx, cfg) {
    var value = cfg.start, done = false, handle, controls, readout;
    ctx.draw(baseDrawing());
    handle = ctx.el('t3090Handle');
    handle.setAttribute('aria-label', cfg.aria);
    handle.setAttribute('aria-valuemin', String(cfg.min));
    handle.setAttribute('aria-valuemax', String(cfg.max));
    handle.setAttribute('aria-orientation', cfg.vertical ? 'vertical' : 'horizontal');
    controls = ctx.extra('<style>.tri3090Controls button{min-width:44px;min-height:48px;max-width:100%;white-space:normal}.tri3090Controls button:focus-visible{outline:3px solid #b45309;outline-offset:3px}.tri3090Controls{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px;padding:12px 8px}.tri3090Controls .triReadout{flex-basis:100%;text-align:center;font-weight:700}</style>'
      + '<div class="tri3090Controls"><div class="triReadout" data-readout role="status" aria-live="polite" aria-atomic="true"></div>'
      + '<button type="button" data-shift="-1" aria-label="' + cfg.decrease + '">− ' + cfg.unit + '</button>'
      + '<button type="button" data-shift="1" aria-label="' + cfg.increase + '">+ ' + cfg.unit + '</button>'
      + '<button type="button" data-check>בדוק את המשולש</button></div>');
    readout = controls.querySelector('[data-readout]');
    ctx.register('triangleControls', controls);
    var checkButton = controls.querySelector('[data-check]');
    ctx.register('triangleCheck', checkButton);
    function render() {
      var model = cfg.model(value), A = model.A, B = model.B, C = model.C;
      ctx.el('triangleBody').setAttribute('d', 'M' + A.x + ' ' + A.y + ' L' + B.x + ' ' + B.y + ' L' + C.x + ' ' + C.y + ' Z');
      ctx.el('rightAngle').setAttribute('d', 'M' + A.x + ' ' + (A.y - 17) + ' L' + (A.x + 17) + ' ' + (A.y - 17) + ' L' + (A.x + 17) + ' ' + A.y);
      line(ctx, 'shortSide', A, model.shortVertical ? B : C);
      line(ctx, 'longSide', A, model.shortVertical ? C : B);
      line(ctx, 'hypSide', B, C);
      moveLabel(ctx, 'targetText', 201, 24, cfg.targetLabel);
      moveLabel(ctx, 'pointA', A.x - 20, A.y + 21, 'A');
      moveLabel(ctx, 'pointB', B.x - 20, B.y - 7, 'B');
      moveLabel(ctx, 'pointC', C.x + 17, C.y + 21, 'C');
      // Side names are printed outside the triangle; angles inside it.
      moveLabel(ctx, model.shortVertical ? 'shortText' : 'longText', A.x - 28, (A.y + B.y) * 0.5, model.verticalLabel);
      moveLabel(ctx, model.shortVertical ? 'longText' : 'shortText', (A.x + C.x) * 0.5, A.y + 29, model.horizontalLabel);
      moveLabel(ctx, 'hypText', (B.x + C.x) * 0.5 + 30, (B.y + C.y) * 0.5 - 17, model.hypLabel);
      moveLabel(ctx, 'angleB', B.x + 25, B.y + 38, model.angleB);
      moveLabel(ctx, 'angleC', C.x - 40, C.y - 12, model.angleC);
      handle.setAttribute('transform', 'translate(' + model.handle.x + ' ' + model.handle.y + ')');
      handle.setAttribute('aria-valuenow', String(value));
      handle.setAttribute('aria-valuetext', cfg.valueText(value, model));
      readout.textContent = cfg.valueText(value, model);
      ctx.caption(model.caption);
    }
    function setValue(n) {
      if (done) return;
      value = clamp(Math.round(n / cfg.increment) * cfg.increment, cfg.min, cfg.max);
      render();
      ctx.note(cfg.prompt);
    }
    function checkTriangle() {
      if (done) return;
      if (value !== cfg.answer) {
        ctx.sfx('error'); ctx.note(cfg.miss(value));
        ctx.say(cfg.wrongSay, { mood: 'think' });
        return;
      }
      done = true;
      ctx.note(cfg.success, 'good');
      ctx.caption(cfg.finalCaption);
      handle.setAttribute('aria-disabled', 'true');
      controls.querySelectorAll('button').forEach(function (button) { button.disabled = true; });
      ctx.sfx('correct'); ctx.burst(14);
      ctx.solved();
      ctx.say(cfg.win, { mood: 'happy', attn: true });
    }
    controls.querySelectorAll('[data-shift]').forEach(function (button) {
      button.addEventListener('click', function () { setValue(value + Number(button.getAttribute('data-shift')) * cfg.increment); });
    });
    checkButton.addEventListener('click', checkTriangle);
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); setValue(value + delta * cfg.increment); }
      else if (event.key === 'Home') { event.preventDefault(); setValue(cfg.min); }
      else if (event.key === 'End') { event.preventDefault(); setValue(cfg.max); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); checkTriangle(); }
    });
    ctx.drag(handle, {
      move: function (x, y) { setValue(cfg.project(x, y)); },
      end: checkTriangle
    });
    render();
    ctx.note(cfg.prompt);
  }

  function angleGate(ctx) {
    triangleLab(ctx, {
      min: 20, max: 45, increment: 5, start: 20, answer: 30,
      unit: '5°', aria: 'הזווית ב־B; גרור את C אופקית, שנה בחיצים בחמש מעלות, ואשר ב־Enter או ברווח',
      decrease: 'הקטן את הזווית ב־B בחמש מעלות', increase: 'הגדל את הזווית ב־B בחמש מעלות',
      targetLabel: '∠A = 90° · BC = 12 · ∠B = 30° ?',
      project: function (x) { return Math.asin(clamp((x - 64) / 230, 0, 1)) * 180 / Math.PI; },
      model: function (theta) {
        var radians = theta * Math.PI / 180;
        var A = { x: 64, y: 276 }, B = { x: 64, y: 276 - 230 * Math.cos(radians) }, C = { x: 64 + 230 * Math.sin(radians), y: 276 };
        var short = 12 * Math.sin(radians), long = 12 * Math.cos(radians);
        return { A: A, B: B, C: C, handle: C, shortVertical: false,
          short: short, long: long, verticalLabel: theta === 30 ? '6√3' : '≈' + approx(long),
          horizontalLabel: theta === 30 ? '6' : '≈' + approx(short), hypLabel: '12',
          angleB: theta + '°', angleC: (90 - theta) + '°',
          caption: m('∠B = ' + theta + '° · AC ' + (theta === 30 ? '= 6' : '≈ ' + approx(short))) + ' · היתר נשאר 12 ס״מ'
        };
      },
      valueText: function (theta, model) { return 'זווית B: ' + theta + ' מעלות; הצלע שמולה AC: ' + (theta === 30 ? '6' : 'בקירוב ' + approx(model.short)) + ' ס״מ; היתר BC: 12 ס״מ.'; },
      prompt: 'הזווית ב־A ישרה. שנה את B ל־30° ובדוק: רק אז AC, הצלע שמולה, היא חצי היתר. בגרירה, בכפתורי חמש מעלות או בחיצים; Enter או רווח בודקים.',
      miss: function (theta) { return 'כרגע זווית B היא ' + m(theta + '°') + ', ולכן המשולש אינו 30–60–90 לפי הסימון ב־B. לא מספיק שיש זווית ישרה; שנה את B ל־30°.'; },
      wrongSay: 'זהירות: היחס של חצי היתר אינו כלל לכל משולש ישר־זווית.',
      success: 'נתון ' + m('∠A = 90°') + ', וכעת ' + m('∠B = 30°') + '. לכן ' + m('∠C = 60°') + ' והצלע שמול 30°, כלומר AC, היא חצי היתר: ' + m('AC = 12 ÷ 2 = 6') + ' ס״מ.',
      finalCaption: m('AC = 6 · AB = 6√3 · BC = 12'),
      win: 'מצאת את התנאי המדויק, וגם את הצלע שמול הזווית הקטנה.'
    });
  }

  function scaleLab(ctx) {
    triangleLab(ctx, {
      min: 2, max: 6, increment: 1, start: 2, answer: 5,
      unit: '1 ס״מ', aria: 'אורך הניצב הקצר AB; גרור את C אופקית או שנה בחיצים, ואשר ב־Enter או ברווח',
      decrease: 'הקטן את הניצב הקצר בסנטימטר אחד', increase: 'הגדל את הניצב הקצר בסנטימטר אחד',
      targetLabel: '∠A = 90° · ∠C = 30° · BC = 10 ?',
      project: function (x) { return (x - 60) / (24 * ROOT); },
      model: function (a) {
        var A = { x: 60, y: 260 }, B = { x: 60, y: 260 - 24 * a }, C = { x: 60 + 24 * a * ROOT, y: 260 };
        return { A: A, B: B, C: C, handle: C, shortVertical: true,
          verticalLabel: String(a), horizontalLabel: a + '√3', hypLabel: String(2 * a),
          angleB: '60°', angleC: '30°',
          caption: 'קצר : ארוך : יתר = ' + m('1 : √3 : 2') + ' · ' + m('AB = ' + a + ' · AC = ' + a + '√3 · BC = ' + (2 * a))
        };
      },
      valueText: function (a) { return 'הניצב הקצר AB: ' + a + ' ס״מ; הארוך AC: ' + a + ' כפול שורש שלוש ס״מ; היתר BC: ' + (2 * a) + ' ס״מ. הזוויות תמיד 30, 60, 90 מעלות.'; },
      prompt: 'כל המשולש גדל באותו גורם, והזוויות נשמרות. מצא יתר של 10 ס״מ. גרור את C, השתמש בכפתורי סנטימטר או בחיצים; בדוק בכפתור, ב־Enter או ברווח.',
      miss: function (a) { return 'היתר כרגע ' + m('2 · ' + a + ' = ' + (2 * a)) + ' ס״מ. כדי לקבל יתר 10, הניצב הקצר חייב להיות חצי ממנו.'; },
      wrongSay: 'הניצב הקצר הוא יחידה אחת, הארוך שורש שלוש יחידות והיתר שתי יחידות.',
      success: 'כשהניצב שמול 30° הוא ' + m('AB = 5') + ', הניצב הארוך הוא ' + m('AC = 5√3') + ' והיתר ' + m('BC = 10') + ' ס״מ. היחס נשמר אף שהאורכים השתנו.',
      finalCaption: m('AB = 5 · AC = 5√3 · BC = 10'),
      win: 'הגדלת משולש שלם, לא צלע אחת בלבד. היחסים נשארו קבועים.'
    });
  }

  function inverseLab(ctx) {
    triangleLab(ctx, {
      min: 2, max: 8, increment: 1, start: 4, answer: 6, vertical: true,
      unit: '1 ס״מ', aria: 'מועמד לאורך הניצב הקצר AB; גרור את B אנכית, חץ מעלה מגדיל וחץ מטה מקטין, ואשר ב־Enter או ברווח',
      decrease: 'הקטן את המועמד AB בסנטימטר אחד', increase: 'הגדל את המועמד AB בסנטימטר אחד',
      targetLabel: 'AC = 6√3 · ∠A = 90° · ∠C = 30° ?',
      project: function (x, y) { return (275 - y) / 22; },
      model: function (a) {
        var A = { x: 60, y: 275 }, B = { x: 60, y: 275 - 22 * a }, C = { x: 60 + 22 * 6 * ROOT, y: 275 };
        var angle = Math.atan(a / (6 * ROOT)) * 180 / Math.PI;
        return { A: A, B: B, C: C, handle: B, shortVertical: true,
          verticalLabel: String(a), horizontalLabel: '6√3', hypLabel: a === 6 ? '12' : '≈' + approx(Math.sqrt(a * a + 108)),
          angleB: a === 6 ? '60°' : '≈' + (90 - angle).toFixed(1) + '°', angleC: a === 6 ? '30°' : '≈' + angle.toFixed(1) + '°',
          caption: 'בודקים מועמד: ' + m('AB = ' + a + ' · AC = 6√3') + ' · רק המועמד המתאים מקיים גם את זווית היעד 30°'
        };
      },
      valueText: function (a) { return 'מועמד לניצב AB: ' + a + ' ס״מ; הניצב AC נשאר שש כפול שורש שלוש ס״מ; ' + (a === 6 ? 'הזווית ב־C היא 30 מעלות, והיתר 12 ס״מ.' : 'זווית C עדיין אינה 30 מעלות.'); },
      prompt: 'נתוני היעד: זווית A ישרה, C היא 30°, ו־AC שווה שש כפול שורש שלוש ס״מ. השרטוט בודק מועמדים ל־AB; אין להניח שכל מועמד מתאים. גרור את B, שנה בכפתורים או בחיצים, ואשר בכפתור, Enter או רווח.',
      miss: function (a) { return 'אם הניצב הקצר היה ' + m(a) + ', במשולש 30–60–90 הארוך היה ' + m(a + '√3') + ', ולא ' + m('6√3') + '. בטל את גורם שורש שלוש, בלי לרבע את כל האורך.'; },
      wrongSay: 'מה צריך להכפיל בשורש שלוש כדי לקבל שש כפול שורש שלוש?',
      success: 'במשולש ישר־זווית עם ' + m('∠C = 30°') + ', הניצב AB מול 30° והארוך AC מול 60°. לכן ' + m('AB = 6√3 ÷ √3 = 6') + ', ומכאן ' + m('BC = 2 · 6 = 12') + ' ס״מ.',
      finalCaption: m('6√3 ÷ √3 = 6 · BC = 2 · 6 = 12'),
      win: 'חילצת את היחידה הקצרה מתוך הניצב הארוך, ואז מצאת את היתר.'
    });
  }

  var steps = [
    {
      mode: 'intro', tA: 'משולש 30–60–90 עם אליהו',
      sub: 'לא כל משולש ישר־זווית מתאים. נזהה את הזוויות ונחשב צלעות בשלושה מודלים.',
      tip: 'שלום, אני אליהו. במשולש ישר־זווית שיש בו זווית של 30 מעלות, הניצב שמולה הוא חצי היתר.',
      eq: m('30° + 60° + 90° = 180°'),
      note: 'קצר מול 30°, ארוך מול 60°, יתר מול 90°. יחס האורכים הוא ' + m('1 : √3 : 2') + '. אין להסיק אותו ממראה השרטוט בלבד.',
      cue: 'קודם תנאים, אחר כך יחסים', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מכוונים לזווית הנכונה',
      sub: 'היתר קבוע והזווית משתנה. גררו את C, השתמשו בכפתורים או בחיצים; Enter או רווח בודקים.',
      tip: 'A היא זווית ישרה. כש־B תהיה 30 מעלות, הצלע שמולה AC תהיה חצי היתר. שימו לב: כאן C אינה זווית 30 מעלות.',
      aspect: [W, H], alt: 'משולש ישר־זווית A עם יתר BC באורך 12 ס״מ. ידית C משנה את הזווית ב־B ואת הניצבים תוך שמירת היתר; הערכים מתעדכנים, והיעד הוא B שווה 30 מעלות.',
      cue: 'כוונו B ל־30° ובדקו', cueDone: 'התנאי מתקיים והניצב שמולו זוהה', btn: 'המשך ←',
      nudge: { target: 'triangleControls', text: 'הגדילו את B בחמש מעלות בכל צעד, ואז בדקו.' }, setup: angleGate
    },
    {
      mode: 'quiz', tA: 'איזה ניצב הוא חצי היתר?',
      sub: 'נתון במשולש ABC: ' + m('∠A = 90° · ∠B = 30° · BC = 18') + ' ס״מ. מהו אורך AC?',
      tip: 'AC נמצאת מול B, ולכן מול 30 מעלות. BC מול הזווית הישרה היא היתר.',
      btn: 'המשך ←', win: 'נכון. זיהית את הניצב שמול 30 מעלות וחילקת את היתר בשתיים.',
      wrongSay: 'חצי היתר הוא הניצב שמול 30 מעלות, לא הניצב השני ולא היתר עצמו.',
      opts: [
        { t: m('9√3') + ' ס״מ', f: 'זהו אורך AB, הניצב מול 60°, לא AC שנמצאת מול 30°.' },
        { t: m('18') + ' ס״מ', f: '18 הוא היתר BC. AC היא חצי ממנו ולא אותו אורך.' },
        { t: m('9') + ' ס״מ', c: true, f: 'נתונים זווית ישרה ו־30° ב־B. לכן AC מול 30° שווה לחצי BC: ' + m('18 ÷ 2 = 9') + ' ס״מ.' },
        { t: m('36') + ' ס״מ', f: 'הכפלת את היתר בשתיים. כדי לקבל את הניצב מול 30° מחלקים בשתיים; ניצב גם קצר מהיתר.' }
      ],
      hints: ['הצלע שמול B היא AC; היתר מול A הוא BC.', 'במשולש 30–60–90 הניצב שמול 30° שווה למחצית היתר: ' + m('18 ÷ 2') + '.']
    },
    {
      mode: 'scene', tA: 'מגדילים בלי לשנות את היחס',
      sub: 'מצאו יתר 10 ס״מ בגרירת C, בכפתורים או בחיצים. Enter או רווח מאשרים.',
      tip: 'כאן C היא זווית 30 מעלות, ולכן AB הוא הניצב הקצר. שלוש הצלעות משתנות יחד והזוויות נשמרות.',
      aspect: [W, H], alt: 'משולש עם A ישרה, C שווה 30 מעלות ו־B שווה 60 מעלות. גרירת C או כפתורי שינוי מגדילים את כל הצלעות יחד: AB שווה a, AC שווה a כפול שורש שלוש ו־BC שווה שני a.',
      cue: 'שנו את הניצב הקצר עד שהיתר יהיה 10', cueDone: 'היחס נשמר והיתר הגיע ל־10', btn: 'המשך ←',
      nudge: { target: 'triangleControls', text: 'היתר הוא פעמיים הניצב הקצר. איזה ניצב קצר ייתן יתר 10?' }, setup: scaleLab
    },
    {
      mode: 'quiz', tA: 'מן הניצב הקצר לארוך',
      sub: 'במשולש ישר־זווית שזוויותיו 30°, 60°, 90°, הניצב מול 30° הוא ' + m('4') + ' ס״מ. מה אורך הניצב מול 60°?',
      tip: 'הניצב הארוך הוא הניצב הקצר כפול שורש שלוש. לא פי שניים — פי שניים נותן את היתר.',
      btn: 'המשך ←', win: 'בדיוק. הניצב הארוך הוא ארבע כפול שורש שלוש ס״מ.',
      wrongSay: 'הבדילו בין שני גורמים: שורש שלוש לארוך, שתיים ליתר.',
      opts: [
        { t: m('8') + ' ס״מ', f: 'זהו היתר: ' + m('2 · 4 = 8') + '. הניצב הארוך הוא ארבע כפול שורש שלוש.' },
        { t: m('4√3') + ' ס״מ', c: true, f: 'יחס קצר לארוך הוא אחת לשורש שלוש. לכן האורך הוא ' + m('4 · √3 = 4√3') + ' ס״מ.' },
        { t: m('4') + ' ס״מ', f: 'זהו הניצב הקצר. הניצבים אינם שווים כשזוויותיהם שמולם הן 30° ו־60°.' },
        { t: m('12') + ' ס״מ', f: 'כפלת בשלוש במקום בשורש שלוש: ' + m('4 · 3 = 12') + '. כאן היתר הוא 8, כך ש־12 גם לא יכול להיות ניצב.' }
      ],
      hints: ['סדר היחס הוא קצר, ארוך, יתר: ' + m('1 : √3 : 2') + '.', 'הארוך הוא ' + m('4 · √3') + ', ללא כפל נוסף בשתיים.']
    },
    {
      mode: 'scene', tA: 'מחזירים את שורש שלוש ליחידה אחת',
      sub: 'הניצב הארוך קבוע: שש כפול שורש שלוש. גררו B אנכית, השתמשו בכפתורים או בחיצים; Enter או רווח בודקים.',
      tip: 'השרטוט בודק מועמדים לניצב הקצר. כדי לקיים גם C שווה 30 מעלות, צריך שהניצב הארוך יהיה הקצר כפול שורש שלוש.',
      aspect: [W, H], alt: 'משולש מועמד עם זווית A ישרה וניצב AC קבוע שש כפול שורש שלוש. B נעה אנכית ומשנה את AB, את היתר ואת הזוויות. רק AB שווה שש מקיים את נתון היעד C שווה 30 מעלות.',
      cue: 'חילצו את הניצב הקצר ואז את היתר', cueDone: 'הניצב הקצר 6 והיתר 12', btn: 'המשך ←',
      nudge: { target: 'triangleControls', text: 'הגורם שורש שלוש מוכפל בניצב הקצר. מהו המקדם בביטוי שש כפול שורש שלוש?' }, setup: inverseLab
    },
    {
      mode: 'quiz', tA: 'ניצב ארוך נתון — מהו היתר?',
      sub: 'במשולש שזוויותיו 30°, 60°, 90°, הניצב מול 60° הוא ' + m('7√3') + ' ס״מ. מה אורך היתר?',
      tip: 'תחילה חלקו את הניצב הארוך בשורש שלוש כדי למצוא את הקצר, ורק אז הכפילו בשתיים.',
      btn: 'המשך ←', win: 'נכון. חילצת שבע יחידות קצרות, והיתר הוא ארבע־עשרה ס״מ.',
      wrongSay: 'לא מנחשים לפי השרטוט: בטלו את גורם שורש שלוש, ואז הכפילו את הניצב הקצר בשתיים.',
      opts: [
        { t: m('14√3') + ' ס״מ', f: 'הכפלת את הניצב הארוך בשתיים. היתר הוא פעמיים הקצר, ולא פעמיים הארוך.' },
        { t: m('7') + ' ס״מ', f: 'זהו הניצב הקצר אחרי ' + m('7√3 ÷ √3 = 7') + '. היתר הוא פעמיים הקצר.' },
        { t: m('21') + ' ס״מ', f: 'הכפלת את הארוך בשורש שלוש וקיבלת ' + m('7√3 · √3 = 21') + '. צריך לחלק בשורש שלוש ואז להכפיל בשתיים.' },
        { t: m('14') + ' ס״מ', c: true, f: 'הקצר הוא ' + m('7√3 ÷ √3 = 7') + ', ולכן היתר ' + m('2 · 7 = 14') + ' ס״מ.' }
      ],
      hints: ['שאלו מהו a אם הארוך הוא ' + m('a√3 = 7√3') + '.', 'הניצב הקצר הוא 7 ס״מ, והיתר הוא ' + m('2 · 7') + ' ס״מ.']
    },
    {
      mode: 'quiz', tA: 'האם זווית ישרה לבדה מספיקה?',
      sub: 'נתון משולש ישר־זווית עם זוויות חדות של 45° ו־45° ויתר באורך ' + m('10') + ' ס״מ. איזו טענה נכונה?',
      tip: 'היחס שלמדנו דורש 30° ו־60°. במשולש הזה הניצבים שווים, אך אף אחד מהם אינו חצי היתר.',
      btn: 'לסיכום ←', win: 'נכון. לא הכללת את יחס 30–60–90 למשולש ישר־זווית אחר.',
      wrongSay: 'בדקו את נתוני הזוויות. תנאי 30 מעלות אינו מתקיים כאן.',
      opts: [
        { t: 'שני הניצבים הם ' + m('5') + ' ס״מ', f: 'חצי היתר אינו מתאים כאן. אם שני הניצבים היו 5, סכום ריבועיהם היה 50, ולא ריבוע היתר 100.' },
        { t: 'אחד הניצבים הוא ' + m('5') + ' והשני ' + m('5√3') + ' ס״מ', f: 'אלה יחסי 30–60–90. כאן שתי הזוויות החדות שוות, לכן גם הניצבים שווים ולא באורכים שונים.' },
        { t: 'לא משתמשים ביחס 30–60–90; שני הניצבים הם ' + m('5√2') + ' ס״מ', c: true, f: 'מול זוויות שוות נמצאות צלעות שוות. אם כל ניצב הוא a, פיתגורס נותן ' + m('2a² = 100 · a² = 50 · a = 5√2') + ', כי אורך צלע חיובי.' },
        { t: 'כל ניצב הוא ' + m('10') + ' ס״מ, כי שתי הזוויות שוות', f: 'הזוויות השוות משוות רק את הניצבים זה לזה, לא ליתר. בכל משולש ישר־זווית לא מנוון היתר ארוך מכל ניצב.' }
      ],
      hints: ['אין כאן זווית 30°. זוויות 45° ו־45° נותנות שני ניצבים שווים.', 'נסמן כל ניצב ב־a: ' + m('a² + a² = 10²') + '. בחרו את השורש החיובי.']
    },
    {
      mode: 'finish', tA: 'סיימתם את משולש 30–60–90',
      sub: 'זיהוי הצלע שמול 30°, חישוב הניצב הארוך, חילוץ יחידת היחס ובדיקת התנאים.',
      tip: 'כל הכבוד! היחס עובד רק עם תנאי הזוויות המתאימים. תמיד זהו איזו צלע מול כל זווית, גם כשהמשולש מסתובב.',
      cue: 'חזרו על היחס עם הנתונים המדויקים', btn: 'שחקו שוב ↻',
      finalLead: 'במשולש שזוויותיו 30°, 60°, 90°, ואם הניצב מול 30° הוא a חיובי:',
      formula: 'קצר : ארוך : יתר = ' + m('a : a√3 : 2a, a > 0') + ' · הקצר הוא חצי היתר; הארוך הוא הקצר כפול שורש שלוש. לא לכל משולש ישר־זווית.'
    }
  ];

  window.NoamGame.boot({
    slug: 'triangle-30-60-90-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'זיהוי הניצב מול שלושים מעלות', math: '18 ÷ 2 = 9' },
      { step: 4, name: 'חישוב הניצב הארוך', math: '4 · √3 = 4√3' },
      { step: 6, name: 'חילוץ היתר מן הניצב הארוך', math: 'a = 7√3 ÷ √3 = 7; c = 2a = 14' },
      { step: 7, name: 'בדיקת תנאי יחס הצלעות', math: '45° ≠ 30° · 2a² = 100' }
    ]
  });
}());
