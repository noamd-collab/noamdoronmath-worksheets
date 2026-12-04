/** נושא 12 בכיתה ח׳: פיתגורס מורכב, שרשרת של שני משולשים; דף לימוד: /advanced-pythagoras-grade-8. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 300, GOOD = '#16713d', WARM = '#b45309';
  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function mh(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
  function label(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 17) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function heb(x, y, value, size) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 15) + '" fill="' + PAL.ink + '">' + value + '</text>';
  }
  function seg(id, a, b, colour, dash) {
    return '<line id="' + id + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1]
      + '" stroke="' + colour + '" stroke-width="4" stroke-linecap="round"' + (dash ? ' stroke-dasharray="7 5"' : '') + '/>';
  }
  function sq(d) { return '<path d="' + d + '" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'; }
  function attrs(el, values) {
    Object.keys(values).forEach(function (key) { el.setAttribute(key, String(values[key])); });
  }
  function handleMarkup(id, title) {
    return '<style>#' + id + ':focus-visible{outline:none}#' + id + ':focus-visible .focusRing{stroke:#b45309;stroke-width:5;fill:#fff7ed}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + title + '" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" aria-valuetext="מוכן להזזה" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="focusRing" r="17" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>'
      + '<circle r="5" fill="#fff"/></g>';
  }
  function lerp(a, b, t) { return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t }; }
  /** Fixed hint about a wrong length, built from squares so that it never teaches guessing. */
  function sizeHint(name, v, target, sumText) {
    return v * v < target * target
      ? 'עוד לא: ' + m(name + '² = ' + v + '² = ' + (v * v)) + ' קטן מהנדרש, ' + sumText + '. נסו אורך גדול יותר.'
      : 'עוד לא: ' + m(name + '² = ' + v + '² = ' + (v * v)) + ' גדול מהנדרש, ' + sumText + '. נסו אורך קטן יותר.';
  }
  /**
   * A chain of stages: stepper stages (a handle on one side, buttons, arrow keys) and choice stages.
   * Each stage unlocks only after an explicit, synchronous check; motion is never required.
   */
  function chain(ctx, cfg) {
    var si = 0, done = false, facts = [], value = 0;
    var slider = ctx.el('chainHandle');
    ctx.svg.setAttribute('role', 'group');
    var box = ctx.extra('<div class="sceneStrip" style="gap:10px;padding:12px;flex-wrap:wrap"><b id="chainTitle"></b>'
      + '<div id="chainSteps" class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="chainMinus" style="min-width:48px;min-height:48px">−</button>'
      + '<bdi id="chainValue" class="var math" aria-live="polite" style="min-width:44px"></bdi>'
      + '<button type="button" id="chainPlus" style="min-width:48px;min-height:48px">+</button></div></div>'
      + '<div id="chainChoices" role="group" style="display:flex;flex-direction:column;gap:8px;width:100%"></div>'
      + '<div id="chainHelp" style="font-size:14px;width:100%"></div></div>');
    var title = box.querySelector('#chainTitle'), stepsBox = box.querySelector('#chainSteps');
    var choices = box.querySelector('#chainChoices'), help = box.querySelector('#chainHelp');
    var minus = box.querySelector('#chainMinus'), plus = box.querySelector('#chainPlus');
    var output = box.querySelector('#chainValue');
    var checkBtn = ctx.button('בדוק', check, { id: 'chainCheck', target: 'chainCheck' });
    checkBtn.style.minHeight = '48px'; checkBtn.style.minWidth = '160px';
    function stage() { return cfg.stages[si]; }
    function facts_() { return facts.length ? facts.join(' · ') : ''; }
    function render() {
      var s = stage();
      title.textContent = s.title;
      var isStep = s.kind === 'step';
      stepsBox.style.display = isStep ? "flex" : "none"; choices.style.display = isStep ? "none" : "flex"; checkBtn.style.display = isStep ? "" : "none";
      slider.setAttribute('display', isStep ? 'inline' : 'none');
      if (isStep) {
        minus.setAttribute('aria-label', s.minus); plus.setAttribute('aria-label', s.plus);
        help.textContent = 'גררו את הידית על הצלע, השתמשו בכפתורי − ו־+, או מקדו אותה עם Tab. חץ ימינה או למעלה מגדיל; חץ שמאלה או למטה מקטין; Home ו־End קופצים לקצוות. Enter, מקש הרווח או כפתור הבדיקה מאשרים.';
        checkBtn.textContent = s.checkLabel; checkBtn.setAttribute('aria-label', s.checkLabel);
        attrs(slider, { 'aria-valuemin': s.min, 'aria-valuemax': s.max, 'aria-label': s.title });
        value = s.start;
        paintValue();
      } else {
        help.textContent = 'בחרו תשובה עם עכבר, מגע או Tab; Enter או מקש הרווח בוחרים, וחצים עוברים בין האפשרויות.';
        choices.innerHTML = '';
        s.options.forEach(function (o, k) {
          var b = document.createElement('button');
          b.type = 'button'; b.innerHTML = o.t; b.dataset.k = String(k);
          b.style.minHeight = '48px'; b.style.minWidth = '44px';
          b.addEventListener('click', function () { choose(o, b); });
          b.addEventListener('keydown', function (ev) {
            var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
            if (!d) return;
            ev.preventDefault();
            var list = choices.querySelectorAll('button');
            list[(k + d + list.length) % list.length].focus();
          });
          choices.appendChild(b);
        });
        ctx.caption(facts_());
        ctx.note(s.prompt);
      }
    }
    function paintValue() {
      var s = stage(), pt = lerp(s.a, s.b, (value - s.min) / (s.max - s.min));
      attrs(slider, { transform: 'translate(' + pt.x + ' ' + pt.y + ')', 'aria-valuenow': value, 'aria-valuetext': s.valueText(value) });
      output.textContent = String(value);
      minus.disabled = done || value <= s.min; plus.disabled = done || value >= s.max;
      var el = ctx.el(s.live.id);
      el.textContent = s.live.name + ' = ' + value;
      ctx.caption((facts_() ? facts_() + ' · ' : '') + m(s.live.name + '² = ' + value + '² = ' + (value * value)) + ' ' + m('(' + s.rule + ')'));
      ctx.note(s.prompt);
    }
    function change(v) {
      var s = stage();
      if (done || s.kind !== 'step') return;
      value = clamp(Math.round(v), s.min, s.max);
      paintValue();
    }
    function advance() {
      var s = stage();
      facts.push(m(s.fact));
      if (s.kind === 'step') ctx.el(s.live.id).textContent = s.live.name + ' = ' + s.target;
      if (si === cfg.stages.length - 1) {
        done = true; minus.disabled = true; plus.disabled = true; checkBtn.disabled = true;
        slider.setAttribute('aria-valuetext', 'המודל נבדק ונכון');
        ctx.caption(facts_());
        ctx.note(cfg.success, 'good');
        ctx.solved();
        ctx.sfx('correct'); ctx.burst(12);
        ctx.say(cfg.win, { mood: 'happy', attn: true });
        return;
      }
      ctx.note(s.success, 'good');
      ctx.sfx('correct');
      si += 1;
      render();
      ctx.note(s.success + ' ' + stage().prompt, 'good');
      ctx.say(s.say, { mood: 'happy' });
    }
    function check() {
      var s = stage();
      if (done || s.kind !== 'step') return;
      if (value === s.target) { advance(); return; }
      ctx.note((s.special && s.special[value]) || sizeHint(s.live.name, value, s.target, s.sumText));
      ctx.sfx('error');
    }
    function choose(o, b) {
      if (done) return;
      if (o.c) { advance(); return; }
      b.disabled = true;
      ctx.note(o.f);
      ctx.sfx('error');
    }
    minus.addEventListener('click', function () { change(value - 1); });
    plus.addEventListener('click', function () { change(value + 1); });
    ctx.register('chainBox', box);
    slider.addEventListener('keydown', function (event) {
      var s = stage();
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); change(value + delta); }
      else if (event.key === 'Home') { event.preventDefault(); change(s.min); }
      else if (event.key === 'End') { event.preventDefault(); change(s.max); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
    });
    ctx.drag(slider, { move: function (x, y) {
      var s = stage();
      if (s.kind !== 'step') return;
      var dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1];
      var t = ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy);
      change(s.min + t * (s.max - s.min));
    }, end: function () {
      if (!done) ctx.note('המיקום עודכן. בדקו אותו עם כפתור הבדיקה, Enter או מקש הרווח.');
    } });
    render();
  }
  var A1 = [60, 170], B1 = [60, 230], C1 = [140, 230], D1 = [218, 126];
  function scene1(ctx) {
    ctx.draw(heb(201, 30, 'שני משולשים ישרי־זווית על אותה צלע', 15)
      + '<path d="M60 170 L140 230 L218 126 Z" fill="' + PAL.main + '" fill-opacity=".08"/>'
      + '<path d="M60 170 L60 230 L140 230 Z" fill="' + PAL.main + '" fill-opacity=".12"/>'
      + seg('s1ab', A1, B1, PAL.ink) + seg('s1bc', B1, C1, PAL.ink) + seg('s1ac', A1, C1, PAL.main)
      + seg('s1cd', C1, D1, PAL.ink) + seg('s1ad', A1, D1, WARM, true)
      + sq('M74 230 V216 H60') + sq('M128.8 221.6 L137.2 210.4 L148.4 218.8')
      + label(40, 204, '6', 17) + label(100, 252, '8', 17) + label(196, 188, '24', 17)
      + label(48, 164, 'A', 16) + label(48, 246, 'B', 16) + label(140, 250, 'C', 16) + label(232, 120, 'D', 16)
      + label(88, 186, 'AC', 15, PAL.main, 'lblAC') + label(110, 122, 'AD', 15, WARM, 'lblAD')
      + label(250, 262, '∠B = 90° , ∠C = 90°', 14)
      + heb(250, 284, 'השרטוט אינו בקנה מידה', 12)
      + handleMarkup('chainHandle', 'ידית'));
    chain(ctx, {
      stages: [
        { kind: 'step', title: 'שלב א: אורך AC במשולש ABC, כאשר ∠B = 90°', min: 4, max: 14, start: 7, target: 10, a: A1, b: C1,
          live: { id: 'lblAC', name: 'AC' }, rule: '6² + 8² = 100', sumText: 'וצריך ' + m('36 + 64 = 100'),
          minus: 'הקטן את AC ביחידה אחת', plus: 'הגדל את AC ביחידה אחת', checkLabel: 'בדוק את AC',
          valueText: function (v) { return 'AC שווה ' + v + '; היתר מול הזווית הישרה ב־B'; },
          prompt: 'ב־ABC הזווית הישרה ב־B, לכן AC הוא היתר. מצאו את האורך שריבועו הוא סכום ריבועי הניצבים 6 ו־8.',
          special: { 14: 'זה סכום האורכים ' + m('6 + 8 = 14') + '. פיתגורס מחבר ריבועים: ' + m('6² + 8² = 100') + ', ואז שורש.' },
          fact: 'AC = 10', success: 'AC = 10 נשמר בכרטיס הנתונים.', say: 'עכשיו AC הוא נתון. איפה הזווית הישרה של ACD?' },
        { kind: 'choice', title: 'שלב ב: מי היתר במשולש ACD, כאשר ∠C = 90°?',
          prompt: 'בכל משולש מסמנים זווית ישרה ורק אז מזהים יתר: הצלע שמולה.',
          options: [
            { t: mh('AD'), c: true },
            { t: mh('AC'), f: 'AC נוגע בזווית הישרה ב־C ולכן הוא ניצב. אל תבחרו יתר לפי הצלע המשופעת: ב־ACD היתר הוא הצלע שמול C.' },
            { t: mh('CD'), f: 'CD יוצא מהקודקוד C שבו הזווית ישרה, ולכן הוא ניצב. היתר הוא הצלע שמול הזווית הישרה.' }],
          success: 'AD הוא היתר, ו־AC הוא ניצב. אין צורך לחשב את AC שוב.', say: 'AC כבר 10, וכאן הוא ניצב.' },
        { kind: 'step', title: 'שלב ג: אורך AD במשולש ACD', min: 20, max: 32, start: 24, target: 26, a: A1, b: D1,
          live: { id: 'lblAD', name: 'AD' }, rule: '10² + 24² = 676', sumText: 'וצריך ' + m('100 + 576 = 676'),
          minus: 'הקטן את AD ביחידה אחת', plus: 'הגדל את AD ביחידה אחת', checkLabel: 'בדוק את AD',
          valueText: function (v) { return 'AD שווה ' + v + '; היתר של ACD'; },
          prompt: 'הניצבים של ACD הם AC = 10 ו־CD = 24. מצאו את האורך שריבועו שווה לסכום ריבועיהם.',
          special: { 34: 'זה סכום האורכים ' + m('10 + 24 = 34') + ', אבל 34 מחוץ לטווח. חברו ריבועים: ' + m('100 + 576 = 676') + '.' },
          fact: 'AD = 26' }
      ],
      success: 'AC = 10 נבדק, ואחריו AD = 26: ' + m('AD² = 10² + 24² = 100 + 576 = 676') + '. ללא AC אי אפשר היה להמשיך לצעד השני.',
      win: 'שרשרת נכונה: קודם AC, ואז AC נעשה ניצב במשולש הבא.'
    });
  }
  var P3 = [60, 155], Q3 = [60, 230], R3 = [160, 230], S3 = [260, 96];
  function scene3(ctx) {
    ctx.draw(heb(201, 30, 'ניצב חסר בשרשרת', 15)
      + '<path d="M60 155 L160 230 L260 96 Z" fill="' + PAL.main + '" fill-opacity=".08"/>'
      + '<path d="M60 155 L60 230 L160 230 Z" fill="' + PAL.main + '" fill-opacity=".12"/>'
      + seg('s3pq', P3, Q3, PAL.ink) + seg('s3qr', Q3, R3, PAL.ink) + seg('s3pr', P3, R3, PAL.main)
      + seg('s3rs', R3, S3, PAL.main) + seg('s3ps', P3, S3, WARM, true)
      + sq('M74 230 V216 H60') + sq('M148.8 221.6 L157.2 210.4 L168.4 218.8')
      + label(40, 196, '9', 17) + label(110, 252, '12', 17) + label(160, 140, '25', 17, WARM)
      + label(48, 150, 'P', 16) + label(48, 246, 'Q', 16) + label(160, 252, 'R', 16) + label(274, 92, 'S', 16)
      + label(100, 182, 'PR', 15, PAL.main, 'lblPR') + label(236, 178, 'RS', 15, PAL.main, 'lblRS')
      + label(250, 262, '∠Q = 90° , ∠R = 90°', 14)
      + heb(250, 284, 'השרטוט אינו בקנה מידה', 12)
      + handleMarkup('chainHandle', 'ידית'));
    chain(ctx, {
      stages: [
        { kind: 'step', title: 'שלב א: אורך PR במשולש PQR, כאשר ∠Q = 90°', min: 10, max: 22, start: 12, target: 15, a: P3, b: R3,
          live: { id: 'lblPR', name: 'PR' }, rule: '9² + 12² = 225', sumText: 'וצריך ' + m('81 + 144 = 225'),
          minus: 'הקטן את PR ביחידה אחת', plus: 'הגדל את PR ביחידה אחת', checkLabel: 'בדוק את PR',
          valueText: function (v) { return 'PR שווה ' + v + '; היתר מול הזווית הישרה ב־Q'; },
          prompt: 'ב־PQR הזווית הישרה ב־Q, לכן PR הוא היתר. מצאו את האורך שריבועו הוא סכום ריבועי 9 ו־12.',
          special: { 21: 'זה סכום האורכים ' + m('9 + 12 = 21') + '. מחברים ריבועים: ' + m('81 + 144 = 225') + ', ואז שורש חיובי.' },
          fact: 'PR = 15', success: 'PR = 15 נשמר.', say: 'PR כבר נתון. עכשיו PS הוא היתר.' },
        { kind: 'choice', title: 'שלב ב: איזו משוואה נותנת את RS במשולש PRS, כאשר ∠R = 90° ו־PS = 25?',
          prompt: 'ב־PRS היתר ידוע והניצב PR ידוע. כשהיתר ידוע מחסרים ריבוע ניצב מריבוע היתר.',
          options: [
            { t: mh('RS² = 25² − 15²'), c: true },
            { t: mh('RS² = 25² + 15²'), f: 'יתר ידוע ושני משולשים קשורים: מחסרים את ריבוע הניצב הידוע מריבוע היתר. PS הוא היתר, לכן לא מחברים.' },
            { t: mh('RS = 25 − 15'), f: 'פיתגורס מחבר או מחסר ריבועי אורכים, לא את האורכים עצמם. כאן ' + m('25 − 15 = 10') + ' אינו RS.' }],
          success: 'נכון. משוואת החיסור: ' + m('RS² = 625 − 225 = 400') + '.', say: 'עכשיו מחפשים אורך שריבועו 400.' },
        { kind: 'step', title: 'שלב ג: אורך RS, כך שריבועו שווה לתוצאת החיסור', min: 8, max: 30, start: 12, target: 20, a: R3, b: S3,
          live: { id: 'lblRS', name: 'RS' }, rule: '25² − 15² = 400', sumText: 'וצריך ' + m('625 − 225 = 400'),
          minus: 'הקטן את RS ביחידה אחת', plus: 'הגדל את RS ביחידה אחת', checkLabel: 'בדוק את RS',
          valueText: function (v) { return 'RS שווה ' + v + '; ניצב של PRS'; },
          prompt: 'מצאו את האורך החיובי שריבועו 400.',
          special: { 10: 'זה הפרש האורכים ' + m('25 − 15 = 10') + '. יש לחסר ריבועים: ' + m('625 − 225 = 400') + ', ואז שורש.' },
          fact: 'RS = 20' }
      ],
      success: 'PR = 15 נבדק, ואז ' + m('RS² = 25² − 15² = 625 − 225 = 400') + ', ולכן RS = 20.',
      win: 'ניצב חסר: חיסרת ריבוע ניצב מריבוע יתר, ולקחת שורש חיובי.'
    });
  }
  /** Scene 2: roles of the same side in two triangles. Drag a tag, or select it and press a slot. */
  function scene2(ctx) {
    ctx.draw(heb(201, 30, 'שני משולשים משתפים את הצלע BC', 15)
      + '<path d="M50 130 L170 220 L50 220 Z" fill="' + PAL.main + '" fill-opacity=".12"/>'
      + '<path d="M50 130 L170 220 L230 140 Z" fill="' + WARM + '" fill-opacity=".1"/>'
      + seg('r_ab', [50, 220], [50, 130], PAL.ink) + seg('r_ac', [50, 220], [170, 220], PAL.ink)
      + seg('r_bc', [50, 130], [170, 220], PAL.main) + seg('r_cd', [170, 220], [230, 140], PAL.ink)
      + seg('r_bd', [50, 130], [230, 140], PAL.ink, true)
      + sq('M64 220 V206 H50') + sq('M158.8 211.6 L167.2 200.4 L178.4 208.8')
      + label(36, 180, 'AB', 15) + label(110, 242, 'AC', 15) + label(124, 166, 'BC', 15, PAL.main)
      + label(214, 188, 'CD', 15) + label(140, 126, 'BD', 15)
      + label(38, 126, 'B', 16) + label(38, 238, 'A', 16) + label(176, 242, 'C', 16) + label(244, 136, 'D', 16)
      + label(300, 262, '∠A = 90° , ∠C = 90°', 14)
      + heb(300, 284, 'השרטוט אינו בקנה מידה', 12));
    var tris = [
      { name: 'ABC', right: 'A', slots: [['AB', 'leg', 'r_ab'], ['AC', 'leg', 'r_ac'], ['BC', 'hyp', 'r_bc']] },
      { name: 'BCD', right: 'C', slots: [['BC', 'leg', 'r_bc'], ['CD', 'leg', 'r_cd'], ['BD', 'hyp', 'r_bd']] }
    ];
    var roleText = { leg: 'ניצב', hyp: 'יתר' };
    var sel = null, filled = [0, 0], finished = false;
    var html = '<div class="sceneStrip" style="gap:10px;padding:12px;flex-wrap:wrap"><b>מסמנים זווית ישרה, ואז מוצאים יתר בכל משולש בנפרד</b>'
      + '<div style="font-size:14px;width:100%">גררו תווית אל צלע, או בחרו תווית ואז צלע (עכבר, מגע או Tab עם Enter ומקש הרווח). חצים עוברים בין הכפתורים.</div>';
    tris.forEach(function (t, i) {
      html += '<div role="group" aria-label="משולש ' + t.name + ' עם זווית ישרה ב־' + t.right + '" style="width:100%;display:flex;flex-direction:column;gap:6px">'
        + '<div style="font-weight:700">' + 'משולש ' + mh(t.name) + ', ' + mh('∠' + t.right + ' = 90°') + '</div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap" dir="rtl">';
      t.slots.forEach(function (s, k) {
        html += '<button type="button" data-slot="' + i + '-' + k + '" aria-label="הצלע ' + s[0] + ', עדיין בלי תווית" style="min-height:48px;min-width:96px">'
          + mh(s[0]) + ' : ?</button>';
      });
      html += '</div><div style="display:flex;gap:8px;flex-wrap:wrap" dir="rtl">';
      ['leg', 'leg', 'hyp'].forEach(function (r, k) {
        html += '<button type="button" data-tok="' + i + '-' + k + '" data-role="' + r + '" aria-pressed="false" style="min-height:48px;min-width:80px;touch-action:none;background:' + PAL.soft + '">'
          + roleText[r] + '</button>';
      });
      html += '</div></div>';
    });
    html += '<div id="r2Final" style="width:100%;display:none;flex-direction:column;gap:8px"><div style="font-weight:700">'
      + 'האם הצלע המשותפת ' + mh('BC') + ' יכולה להיות יתר באחד המשולשים וניצב בשני?</div>'
      + '<div style="display:flex;gap:8px"><button type="button" data-ans="yes" style="min-height:48px;min-width:96px">כן</button>'
      + '<button type="button" data-ans="no" style="min-height:48px;min-width:96px">לא</button></div></div></div>';
    var box = ctx.extra(html);
    ctx.register('r2Box', box);
    var all = box.querySelectorAll('button');
    function mark(slotBtn, i, k) {
      var t = tris[i], s = t.slots[k];
      slotBtn.innerHTML = mh(s[0]) + ' : ' + roleText[s[1]];
      slotBtn.setAttribute('aria-label', 'הצלע ' + s[0] + ', ' + roleText[s[1]] + ', נקבע');
      slotBtn.style.background = PAL.goodSoft || '#e9f9ef';
      attrs(ctx.el(s[2]), { stroke: s[1] === 'hyp' ? WARM : PAL.main });
    }
    function say(text, tone) { ctx.note(text, tone); }
    function place(tok, slotBtn) {
      if (finished || !tok || !slotBtn || tok.dataset.used) return;
      var ti = tok.dataset.tok.split('-'), si = slotBtn.dataset.slot.split('-');
      if (ti[0] !== si[0]) { say('התווית שייכת למשולש האחר. כל משולש מקבל ניצב, ניצב ויתר משלו.'); ctx.sfx('error'); return; }
      var i = Number(si[0]), k = Number(si[1]), t = tris[i], s = t.slots[k];
      if (slotBtn.dataset.done) { say('הצלע הזאת כבר סומנה. בחרו צלע אחרת.'); return; }
      if (tok.dataset.role !== s[1]) {
        ctx.sfx('error');
        if (s[1] === 'hyp') say(s[0] === 'BC' ? 'BC מול הזווית הישרה A ב־ABC, לכן שם היא היתר. היתר הוא הצלע שמול הזווית הישרה, בכל משולש בנפרד.'
          : 'BD היא הצלע שמול הזווית הישרה C ב־BCD, לכן היא היתר. אין להניח יתר לפי הצלע המשופעת.');
        else say(s[0] === 'BC' ? 'במשולש BCD הזווית הישרה ב־C, ו־BC נוגעת בה. לכן כאן BC היא ניצב, גם אם ב־ABC היא יתר.'
          : 'הצלע ' + s[0] + ' נוגעת בזווית הישרה ' + t.right + ', ולכן היא ניצב.');
        return;
      }
      slotBtn.dataset.done = '1'; tok.dataset.used = "1"; tok.style.display = "none"; tok.setAttribute('aria-pressed', 'false'); sel = null;
      mark(slotBtn, i, k);
      filled[i] += 1; ctx.sfx('click');
      say(s[0] + ' הוא ' + roleText[s[1]] + ' במשולש ' + t.name + '.', 'good');
      if (filled[0] + filled[1] === 6) {
        box.querySelector("#r2Final").style.display = "flex";
        say('שני המשולשים מלאים. עכשיו עונים על שאלת הסיכום על BC.', 'good');
      }
    }
    function pick(tok) {
      if (tok.dataset.used) return;
      all.forEach(function (b) { if (b.dataset.tok) b.setAttribute('aria-pressed', 'false'); });
      if (sel === tok) { sel = null; return; }
      sel = tok; tok.setAttribute('aria-pressed', 'true');
      tok.style.outline = '';
      say('נבחרה התווית ' + roleText[tok.dataset.role] + '. עכשיו בחרו צלע.');
    }
    box.querySelectorAll('[data-tok]').forEach(function (tok) {
      tok.addEventListener('click', function () { pick(tok); });
      tok.addEventListener('pointerdown', function (e) {
        if (tok.dataset.used) return;
        var sx = e.clientX, sy = e.clientY, moved = false;
        function mv(ev) {
          if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) { moved = true; ctx.dragging(true); tok.style.pointerEvents = 'none'; tok.style.zIndex = '5'; }
          if (moved) tok.style.transform = 'translate(' + (ev.clientX - sx) + 'px,' + (ev.clientY - sy) + 'px)';
        }
        function up(ev) {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          if (!moved) return;
          ctx.dragging(false);
          tok.style.pointerEvents = ''; tok.style.transform = ''; tok.style.zIndex = '';
          var el = document.elementFromPoint(ev.clientX, ev.clientY);
          var target = el && el.closest ? el.closest('[data-slot]') : null;
          if (target) place(tok, target);
        }
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
    });
    box.querySelectorAll('[data-slot]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (sel) place(sel, b); else say('בחרו קודם תווית: ניצב או יתר.');
      });
    });
    box.addEventListener('keydown', function (ev) {
      var d = { ArrowRight: -1, ArrowLeft: 1, ArrowDown: 1, ArrowUp: -1 }[ev.key];
      if (!d || !ev.target.closest('button')) return;
      var list = [].slice.call(box.querySelectorAll('button')).filter(function (b) { return b.offsetParent !== null; });
      var at = list.indexOf(ev.target);
      if (at < 0) return;
      ev.preventDefault();
      list[(at + d + list.length) % list.length].focus();
    });
    box.querySelectorAll('[data-ans]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (finished) return;
        if (b.dataset.ans === 'yes') {
          finished = true;
          say('נכון. ' + 'BC היא יתר ב־ABC כי היא מול ∠A = 90°, וניצב ב־BCD כי היא נוגעת ב־∠C = 90°. תפקיד הצלע נקבע בכל משולש בנפרד.', 'good');
          ctx.solved(); ctx.sfx('correct'); ctx.burst(12);
          ctx.say('אותה צלע, שני תפקידים. זה לב השרשרת.', { mood: 'happy', attn: true });
        } else {
          b.disabled = true; ctx.sfx('error');
          say('הצלע BC מול הזווית הישרה ב־ABC, אבל נוגעת בזווית הישרה ב־BCD. תפקיד הצלע נקבע בכל משולש בנפרד, ולכן התשובה כן.');
        }
      });
    });
    ctx.caption(m('∠A = 90°') + ' · ' + m('∠C = 90°'));
    say('בחרו תווית ואז צלע, או גררו אותה. במקלדת: Tab עובר בין הכפתורים, Enter או רווח בוחרים, וחיצים עוברים בין הצלעות. התחילו מסימון הזווית הישרה של כל משולש.');
  }
  var steps = [
    {
      mode: 'intro', tA: 'שרשרת פיתגורס עם אליהו',
      sub: 'בשרטוט מורכב יש כמה משולשים ישרי־זווית. אורך שחישבנו באחד יכול להיות נתון בשני.',
      tip: 'קודם מסמנים זווית ישרה, אחר כך מחשבים. אני אליהו, ונעבור משולש אחרי משולש.',
      emoji: '🔗', eq: m('a² + b² = c²'),
      note: 'המשפט חל רק במשולש ישר־זווית, ו־' + m('c') + ' הוא היתר: הצלע שמול הזווית הישרה. יתר באחד המשולשים יכול להיות ניצב בשני. לוקחים שורש חיובי, ולא מעגלים בין שלבים. ניתן לפעול בגרירה, בכפתורי המסך או במקלדת (Tab, Enter, מקש הרווח וחצים).',
      cue: 'מתחילים בסימון הזווית הישרה', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שרשרת של שני משולשים',
      sub: 'חשבו את AC, זהו את היתר של המשולש השני, וחשבו את AD. גררו את הידית או השתמשו בכפתורים ובמקלדת.',
      tip: 'ב־ABC הזווית הישרה ב־B, וב־ACD ב־C. את AC מחשבים פעם אחת, ואז הוא ניצב במשולש הבא.',
      aspect: [W, H], alt: 'משולש ABC ישר־זווית ב־B עם AB שווה 6 ו־BC שווה 8, ומשולש ACD ישר־זווית ב־C עם CD שווה 24. הצלע AC משותפת. השרטוט אינו בקנה מידה.',
      cue: 'פתרו את שלושת השלבים לפי הסדר', cueDone: 'השרשרת נפתרה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'chainBox', text: 'התחילו ב־AC: הזיזו את הידית בגרירה, בכפתורים או בחיצים, ואז בדקו.' },
      setup: scene1
    },
    {
      mode: 'quiz', tA: 'חישוב קדימה בשתי פעמים',
      sub: 'משולש ABC ישר־זווית ב־A, ו־AB = 9 ו־AC = 12. משולש BCD ישר־זווית ב־C, ו־CD = 20. מהו BD?',
      tip: 'חשבו תחילה את BC. במשולש BCD הוא נוגע בזווית הישרה ב־C, ולכן הוא ניצב.',
      btn: 'המשך ←', win: 'נכון. BC = 15, ואחריו BD = 25.',
      wrongSay: 'קודם BC מתוך ABC, ורק אז BD. מחברים ריבועים ולוקחים שורש חיובי.',
      opts: [
        { t: m('35'), f: 'חיברת אורכים: ' + m('15 + 20 = 35') + '. משפט פיתגורס מחבר ריבועים, לא אורכים.' },
        { t: m('25'), c: true, f: 'BC² = 81 + 144 = 225, לכן BC = 15. ב־BCD הניצבים הם BC ו־CD: ' + m('BD² = 15² + 20² = 225 + 400 = 625') + ', לכן ' + m('BD = 25') + '.' },
        { t: m('√544'), f: 'דילגת על BC, כאילו AC הוא ניצב של BCD: ' + m('12² + 20² = 544') + '. אין מספיק נתונים לצעד השני: חסר BC מהמשולש הראשון.' },
        { t: m('625'), f: 'זה BD², ולא אורך. כדי לקבל אורך לוקחים שורש חיובי: ' + m('√625 = 25') + '.' }
      ],
      hints: ['חשבו BC מתוך ABC: ' + m('9² + 12²') + '.', 'ב־BCD הניצבים הם BC ו־CD. חברו את הריבועים והוציאו שורש חיובי.']
    },
    {
      mode: 'scene', tA: 'מי היתר כאן?',
      sub: 'הצלע BC משותפת לשני משולשים. גררו תוויות לצלעות, או בחרו תווית ואז צלע בכפתורים או במקלדת.',
      tip: 'בכל משולש מסמנים את הזווית הישרה, ואז היתר הוא הצלע שמולה. הצלע המשותפת מקבלת תפקיד לפי כל משולש בנפרד.',
      aspect: [W, H], alt: 'משולש ABC ישר־זווית ב־A ומשולש BCD ישר־זווית ב־C חולקים את הצלע BC. ב־ABC הצלע BC מול הזווית הישרה, וב־BCD היא נוגעת בזווית הישרה.',
      cue: 'מלאו תפקידים בשני המשולשים ועִנו על שאלת הסיכום', cueDone: 'התפקידים נקבעו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'r2Box', text: 'בחרו תווית ואז צלע, או גררו תווית אל הצלע שלה.' },
      setup: scene2
    },
    {
      mode: 'quiz', tA: 'הפוך: היתר ידוע',
      sub: 'משולש ABC ישר־זווית ב־B, ו־AB = 12 ו־BC = 16. משולש ACD ישר־זווית ב־C, והיתר AD = 29. מהו CD?',
      tip: 'AC הוא ניצב ב־ACD, ו־AD הוא היתר. כשהיתר ידוע מחסרים ריבוע ניצב מריבוע היתר.',
      btn: 'המשך ←', win: 'נכון. AC = 20, ואחריו CD = 21.',
      wrongSay: 'היתר ידוע ושני משולשים קשורים: מחסרים את ריבוע הניצב הידוע מריבוע היתר.',
      opts: [
        { t: m('9'), f: 'חיסרת אורכים: ' + m('29 − 20 = 9') + '. פיתגורס מחסר ריבועים: ' + m('29² − 20² = 441') + '.' },
        { t: m('√1241'), f: 'חיברת ' + m('841 + 400 = 1241') + '. AD הוא היתר, ולכן מחסרים את ריבוע הניצב הידוע מריבוע היתר.' },
        { t: m('21'), c: true, f: 'AC² = 144 + 256 = 400, לכן AC = 20. ב־ACD: ' + m('CD² = 29² − 20² = 841 − 400 = 441') + ', ולכן ' + m('CD = 21') + '.' },
        { t: m('441'), f: 'זה CD², ולא אורך. אורך מתקבל בשורש חיובי: ' + m('√441 = 21') + '.' }
      ],
      hints: ['חשבו AC מתוך ABC: ' + m('12² + 16²') + '.', 'ב־ACD היתר הוא AD = 29. כתבו ' + m('CD² = 29² − AC²') + '.']
    },
    {
      mode: 'scene', tA: 'ניצב מתוך שרשרת',
      sub: 'חשבו PR, בחרו משוואת חיסור, ומצאו את RS. גררו את הידית או השתמשו בכפתורים ובמקלדת.',
      tip: 'בשרשרת הזאת היתר PS ידוע. אחרי PR מחסרים ריבוע ניצב מריבוע היתר.',
      aspect: [W, H], alt: 'משולש PQR ישר־זווית ב־Q עם PQ שווה 9 ו־QR שווה 12, ומשולש PRS ישר־זווית ב־R עם היתר PS שווה 25. השרטוט אינו בקנה מידה.',
      cue: 'פתרו את שלושת השלבים לפי הסדר', cueDone: 'ה־RS נמצא. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'chainBox', text: 'התחילו ב־PR: גררו את הידית, השתמשו בכפתורים או בחיצים, ובדקו.' },
      setup: scene3
    },
    {
      mode: 'quiz', tA: 'זיהוי תפקידי הצלעות',
      sub: 'משולש ABC ישר־זווית ב־A, ו־AB = 9 ו־AC = 12. משולש BCD ישר־זווית ב־C, ו־CD = 8. מהו BD?',
      tip: 'שימו לב איפה הזווית הישרה של BCD. BC נוגע בה, ולכן הוא לא היתר בשלב השני.',
      btn: 'המשך ←', win: 'נכון. BC = 15 ניצב, ו־BD = 17.',
      wrongSay: 'סמנו קודם את הזווית הישרה ב־C. הצלע שנוגעת בה היא ניצב.',
      opts: [
        { t: m('√161'), f: 'חיסרת ' + m('15² − 8² = 161') + ', כאילו BC הוא יתר. BC נוגע בזווית הישרה ב־C ולכן הוא ניצב, ומחברים ריבועים.' },
        { t: m('23'), f: 'חיברת אורכים: ' + m('15 + 8 = 23') + '. פיתגורס מחבר ריבועים, לא את האורכים עצמם.' },
        { t: m('17'), c: true, f: 'BC² = 81 + 144 = 225, לכן BC = 15. ∠C = 90°, לכן BC ניצב: ' + m('BD² = 15² + 8² = 225 + 64 = 289') + ', ולכן ' + m('BD = 17') + '.' },
        { t: m('289'), f: 'זה BD², ולא אורך. כדי לקבל אורך לוקחים שורש חיובי: ' + m('√289 = 17') + '.' }
      ],
      hints: ['חשבו BC מתוך ABC. אחר כך שאלו איפה הזווית הישרה של BCD.', 'ב־BCD הניצבים הם BC ו־CD. חברו ' + m('15²') + ' ו־' + m('8²') + '.']
    },
    {
      mode: 'quiz', tA: 'ביקורת סיכום',
      sub: 'משולש ישר־זווית עם ניצבים 7 ו־24. היתר שלו הוא ניצב במשולש ישר־זווית שני, שבו הניצב האחר הוא 60. מהו היתר של המשולש השני?',
      tip: 'שני צעדים: היתר הראשון, ואחר כך יתר שני. לא מעגלים ולא מדלגים.',
      btn: 'לסיכום ←', win: 'נכון. היתר הראשון 25, והיתר השני 65.',
      wrongSay: 'כאן שני הניצבים של המשולש השני ידועים, והיתר חסר. לכן מחברים ריבועים.',
      opts: [
        { t: m('85'), f: 'חיברת אורכים: ' + m('25 + 60 = 85') + '. פיתגורס מחבר ריבועים, ולא את האורכים.' },
        { t: m('√2975'), f: 'חיסרת ' + m('3600 − 625 = 2975') + '. כאן היתר חסר, ולכן מחברים ריבועים: ' + m('625 + 3600 = 4225') + '.' },
        { t: m('4225'), f: 'זה c², ולא אורך. כדי לקבל אורך לוקחים שורש חיובי: ' + m('√4225 = 65') + '.' },
        { t: m('65'), c: true, f: 'היתר הראשון: ' + m('7² + 24² = 49 + 576 = 625') + ', לכן 25. אחר כך ' + m('25² + 60² = 625 + 3600 = 4225') + ', לכן ' + m('65') + '.' }
      ],
      hints: ['חשבו קודם את היתר של משולש 7 ו־24.', 'היתר הזה הוא ניצב במשולש השני, לצד 60. חברו ריבועים.']
    },
    {
      mode: 'finish', tA: 'מהשרטוט לשרשרת חישוב',
      sub: 'סימנו זווית ישרה, זיהינו יתר בכל משולש, וחישבנו לפי הסדר.',
      tip: 'כל הכבוד! בכל משולש בנפרד מסמנים זווית ישרה ומוצאים יתר, ואחר כך מחשבים אורך חיובי לפני המעבר למשולש הבא.',
      cue: 'חוזרים לדף הלימוד, לבונוס או משחקים שוב', btn: 'שחקו שוב ↻',
      finalLead: 'כללי העבודה: יתר חסר מחברים ריבועים, וניצב חסר מחסרים; אורך הוא שורש חיובי.',
      formula: m('c = √(a² + b²)') + ' · ' + m('b = √(c² − a²)') + ' · בכל משולש ממלאים תחילה את הזווית הישרה. המשחק עוסק בשרשרת של שני משולשים ישרי־זווית, ואינו כיסוי מלא של הנושא.'
    }
  ];
  var levels = [
    { name: 'רמה א׳', pre: 'ניצבים 3 ו־4; אחר כך ניצב 12.', parts: [['היתר הראשון', 5, '3² + 4² = 25'], ['היתר השני', 13, '5² + 12² = 169']] },
    { name: 'רמה ב׳', pre: 'ניצבים 6 ו־8; אחר כך ניצב 24.', parts: [['היתר הראשון', 10, '6² + 8² = 100'], ['היתר השני', 26, '10² + 24² = 676']] },
    { name: 'מצוינות', pre: 'ניצבים 7 ו־24; אחר כך ניצב 60; אחר כך ניצב 72.', parts: [['היתר הראשון', 25, '7² + 24² = 625'], ['היתר השני', 65, '25² + 60² = 4225'], ['היתר השלישי', 97, '65² + 72² = 9409']] }
  ];
  window.NoamGame.boot({
    slug: 'advanced-pythagoras-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב קדימה בשתי פעמים', math: '√(15² + 20²) = 25' },
      { step: 4, name: 'ניצב חסר אחרי יתר חדש', math: '√(29² − 20²) = 21' },
      { step: 6, name: 'תפקיד משתנה של צלע משותפת', math: '√(15² + 8²) = 17' },
      { step: 7, name: 'אורך לעומת ריבוע', math: '√(25² + 60²) = 65' }
    ],
    bonus: {
      label: 'בונוס: שלוש שרשראות', closeLabel: 'סגור את הבונוס',
      hint: 'בחרו רמה והזינו כל יתר לפי הסדר.',
      setup: function (box) {
        var lv = 0, part = 0, val = 1;
        box.innerHTML = '<div class="bTitle">שלוש שרשראות</div>'
          + '<div class="bSub">בחרו רמה. בכל שלב חשבו יתר חדש, שהופך לניצב בשלב הבא.</div>'
          + '<div class="bLevels" role="group" aria-label="רמות" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"></div>'
          + '<div class="bSub" data-pre></div><div class="bTitle" data-q></div>'
          + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
          + '<button type="button" data-d="-10" aria-label="הקטן ב־10" style="min-height:48px;min-width:48px">−10</button>'
          + '<button type="button" data-d="-1" aria-label="הקטן ב־1" style="min-height:48px;min-width:48px">−</button>'
          + '<span class="var math" data-val dir="ltr" aria-live="polite">1</span>'
          + '<button type="button" data-d="1" aria-label="הגדל ב־1" style="min-height:48px;min-width:48px">+</button>'
          + '<button type="button" data-d="10" aria-label="הגדל ב־10" style="min-height:48px;min-width:48px">+10</button></div></div>'
          + '<div class="bSub">אפשר גם ללחוץ על הכפתורים עם Enter או מקש הרווח, ולהזין מספר בשדה.</div>'
          + '<label class="bSub" style="display:flex;gap:8px;justify-content:center;align-items:center">מספר: <input type="number" min="1" max="200" data-in dir="ltr" style="min-height:44px;min-width:80px;font-size:16px"></label>'
          + '<button type="button" class="bDice" data-check style="min-height:48px;min-width:44px">בדוק</button>'
          + '<div class="bOk" data-out role="status" aria-live="polite"></div>';
        var wrap = box.querySelector('.bLevels'), out = box.querySelector('[data-out]');
        var valEl = box.querySelector('[data-val]'), inp = box.querySelector('[data-in]');
        function show() {
          var L = levels[lv], p = L.parts[part];
          box.querySelector('[data-pre]').textContent = L.name + ': ' + L.pre;
          box.querySelector('[data-q]').textContent = p[0] + ' (שלב ' + (part + 1) + ' מתוך ' + L.parts.length + ')?';
          val = 1; valEl.textContent = '1'; inp.value = '';
        }
        function setVal(v) { val = clamp(Math.round(v), 1, 200); valEl.textContent = String(val); inp.value = String(val); }
        levels.forEach(function (L, k) {
          var b = document.createElement('button');
          b.type = 'button'; b.textContent = L.name; b.style.minHeight = '48px'; b.style.minWidth = '88px';
          b.addEventListener('click', function () { lv = k; part = 0; out.textContent = ''; show(); });
          wrap.appendChild(b);
        });
        box.querySelectorAll('[data-d]').forEach(function (b) {
          b.addEventListener('click', function () { setVal(val + Number(b.dataset.d)); });
        });
        inp.addEventListener('input', function () { if (inp.value !== '') { val = clamp(Math.round(Number(inp.value)), 1, 200); valEl.textContent = String(val); } });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var L = levels[lv], p = L.parts[part];
          if (val === p[1]) {
            out.textContent = 'נכון: ' + m(p[2]) + ', ולכן ' + m(String(p[1])) + '.';
            if (part < L.parts.length - 1) { part += 1; show(); out.textContent = 'נכון! ' + (part) + ' מתוך ' + L.parts.length + ' הושלמו. ממשיכים לשלב הבא.'; } else out.textContent = 'השרשרת הושלמה: ' + m(p[2]) + '.';
          } else out.textContent = 'עוד לא. חברו את ריבועי שני הניצבים וקחו שורש חיובי.';
        });
        show();
      }
    }
  });
}());
