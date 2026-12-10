/** בחירת מדד מרכז: ממוצע כשצריך סכום, חציון מול ערך קיצוני, שכיח לנפוץ ולקטגוריות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var WIDTH = 402;
  var MINUS = '\u2212';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function totalOf(values) { return values.reduce(function (a, b) { return a + b; }, 0); }
  function showNumber(v) { return String(Math.round(v * 100) / 100); }
  function bdi(v) { return '<bdi class="math" dir="ltr">' + v + '</bdi>'; }
  function medianOf(values) {
    var s = values.slice().sort(function (a, b) { return a - b; });
    var h = Math.floor(s.length / 2);
    return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
  }
  function mathSvg(id, x, y, text, colour, size) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" text-anchor="middle" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text, size, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-family="Heebo, sans-serif" font-size="' + (size || 14) + '" font-weight="700" text-anchor="middle" fill="' + PAL.ink + '">' + text + '</text>';
  }
  function mkBtn(parent, label, onClick, id) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (id) b.id = id;
    b.style.cssText = 'min-height:44px;min-width:44px;padding:6px 12px;border:2px solid ' + PAL.main + ';border-radius:12px;background:#fff;color:' + PAL.dark + ';font:700 15px Heebo,sans-serif;cursor:pointer';
    b.addEventListener('click', function () { onClick(b); });
    parent.appendChild(b);
    return b;
  }
  function setPressed(b, on) {
    b.setAttribute('aria-pressed', String(on));
    b.style.background = on ? PAL.warmSoft : '#fff';
    b.style.borderColor = on ? PAL.warm : PAL.main;
  }
  function rowBox(parent, label) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin-top:10px';
    if (label) { var t = document.createElement('div'); t.style.cssText = 'width:100%;text-align:center;font:700 14.5px Heebo,sans-serif;line-height:1.5'; t.innerHTML = label; wrap.appendChild(t); }
    parent.appendChild(wrap);
    return wrap;
  }
  function sliderMarkup(id, label, max) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="0" style="cursor:grab">'
      + '<rect x="-30" y="-30" width="60" height="60" rx="10" fill="transparent"/>'
      + '<circle class="dotFace" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>' + mathSvg(id + 'Value', 0, 28, '', PAL.dark, 15) + '</g>';
  }
  function stepperMarkup(prefix, label) {
    return '<div class="stepper" dir="ltr" style="margin-top:10px"><div class="unit" dir="ltr">'
      + '<button type="button" id="' + prefix + 'Minus" aria-label="הקטן את ' + label + ' באחד">' + MINUS + '</button>'
      + '<bdi class="var math" dir="ltr" id="' + prefix + 'Value" style="min-width:40px" aria-live="polite">0</bdi>'
      + '<button type="button" id="' + prefix + 'Plus" aria-label="הגדל את ' + label + ' באחד">+</button></div></div>';
  }
  function wireSliderKeys(handle, getValue, setValue, maximum) {
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5 }[event.key];
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); setValue(event.key === 'Home' ? 0 : maximum); return;
      }
      if (!delta) return;
      event.preventDefault(); setValue(getValue() + delta);
    });
  }
  var MEASURES = ['ממוצע', 'חציון', 'שכיח'];

  /* סצנה 1: ערך קיצוני מושך את הממוצע ולא את החציון */
  function outlierScene(ctx) {
    var xVal = 30, picked = -1, finished = false, pickBtns = [];
    var X0 = 30, SPAN = 342;
    function px(v) { return X0 + SPAN * v / 60; }
    var drawing = '<line x1="' + X0 + '" y1="130" x2="' + (X0 + SPAN) + '" y2="130" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (var tick = 0; tick <= 60; tick += 10) {
      drawing += '<line x1="' + px(tick) + '" y1="125" x2="' + px(tick) + '" y2="135" stroke="' + PAL.ink + '"/>' + mathSvg('', px(tick), 153, tick, PAL.ink, 13);
    }
    var seen = {};
    [12, 15, 15, 18].forEach(function (v) {
      var level = seen[v] || 0; seen[v] = level + 1;
      drawing += '<circle cx="' + px(v) + '" cy="' + (114 - 20 * level) + '" r="8" fill="' + PAL.dark + '" stroke="#fff" stroke-width="2"/>';
    });
    drawing += sliderMarkup('outDot', 'הנתון החמישי איקס; חיצים משנים באחד ומקשי עמוד בחמש', 60)
      + '<path id="meanMark" d="M0 -9 L7 3 L-7 3 Z" fill="' + PAL.dark + '"/>' + hebSvg(0, 0, 'ממוצע', 13, 'meanLbl')
      + '<path id="medMark" d="M0 -9 L7 3 L-7 3 Z" fill="#a34b0a"/>' + hebSvg(0, 0, 'חציון', 13, 'medLbl');
    ctx.draw(drawing);
    var handle = ctx.el('outDot');
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:1fr 1fr"><div><b>ממוצע</b><span class="math" dir="ltr" id="outMean"></span></div><div><b>חציון</b><span class="math" dir="ltr" id="outMed"></span></div></div>' + stepperMarkup('out', 'הנתון החמישי'));
    ctx.register('outControls', box);
    var big = rowBox(box, '');
    var minus5 = mkBtn(big, MINUS + '5', function () { setX(xVal - 5); }, 'outMinus5');
    minus5.setAttribute('aria-label', 'הקטן את הנתון החמישי בחמש');
    var plus5 = mkBtn(big, '+5', function () { setX(xVal + 5); }, 'outPlus5');
    plus5.setAttribute('aria-label', 'הגדל את הנתון החמישי בחמש');
    var pickRow = rowBox(box, 'מה מתאר הזמנה טיפוסית?');
    [0, 1].forEach(function (k) { pickBtns.push(mkBtn(pickRow, MEASURES[k], function () { picked = k; update(true); }, 'outPick' + k)); });
    function update(acted) {
      var data = [12, 15, 15, 18, xVal];
      var sum = totalOf(data), mean = sum / 5, med = medianOf(data);
      handle.setAttribute('transform', 'translate(' + px(xVal) + ' 56)');
      handle.setAttribute('aria-valuenow', xVal);
      handle.setAttribute('aria-valuetext', 'איקס ' + m(String(xVal)));
      ctx.el('outDotValue').textContent = 'x = ' + xVal;
      ctx.el('meanMark').setAttribute('transform', 'translate(' + px(mean) + ' 176)');
      ctx.el('meanLbl').setAttribute('x', px(mean)); ctx.el('meanLbl').setAttribute('y', 198);
      ctx.el('medMark').setAttribute('transform', 'translate(' + px(med) + ' 208)');
      ctx.el('medLbl').setAttribute('x', px(med)); ctx.el('medLbl').setAttribute('y', 230);
      box.querySelector('#outMean').textContent = '(60 + ' + xVal + ') ÷ 5 = ' + showNumber(mean);
      box.querySelector('#outMed').textContent = '12, 15, 15, 18, ' + xVal + ' → ' + med;
      box.querySelector('#outValue').textContent = String(xVal);
      pickBtns.forEach(function (b, k) { setPressed(b, picked === k); });
      if (xVal >= 50 && picked === 1) {
        ctx.note('נכון: הערך ' + m(String(xVal)) + ' מושך את הממוצע ל־' + m(showNumber(mean)) + ', אבל החציון נשאר ' + m(String(med)) + ' ומתאר את ההזמנה הרגילה.', 'good');
        if (acted && !finished) { finished = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (xVal >= 50 && picked === 0) {
        ctx.note('הערך ' + m(String(xVal)) + ' מושך את הממוצע ל־' + m(showNumber(mean)) + ', גבוה מרוב ההזמנות. נסה את החציון.');
      } else if (picked >= 0) {
        ctx.note('כדי לראות מה ערך קיצוני עושה, הזז את x ל־' + m('50') + ' ומעלה. כרגע הממוצע ' + m(showNumber(mean)) + ' והחציון ' + m(String(med)) + '.');
      } else if (xVal >= 50) {
        ctx.note('הממוצע ' + m(showNumber(mean)) + ' והחציון ' + m(String(med)) + '. איזה מדד מתאר הזמנה טיפוסית? בחר מדד בכפתורים.');
      } else {
        ctx.note('ארבעה נתונים קרובים וחמישי נע. הממוצע ' + m(showNumber(mean)) + ', החציון ' + m(String(med)) + '. הזז את x ימינה עד ' + m('50') + ' ומעלה.');
      }
    }
    function setX(v) { xVal = clamp(Math.round(v), 0, 60); ctx.sfx('tick'); update(true); }
    wireSliderKeys(handle, function () { return xVal; }, setX, 60);
    box.querySelector('#outMinus').addEventListener('click', function () { setX(xVal - 1); });
    box.querySelector('#outPlus').addEventListener('click', function () { setX(xVal + 1); });
    ctx.drag(handle, { move: function (x) { setX((x - X0) * 60 / SPAN); } });
    ctx.button('התחל מחדש', function () { xVal = 30; picked = -1; update(false); }, { id: 'resetOut', ghost: true });
    update(false);
  }

  /* סצנה 2: שכיח לנפוץ ולקטגוריות */
  function modeScene(ctx) {
    var counts = [1, 4, 1, 1, 1], stage = 0, secs = [], pressed = {};
    var drawing = '<line x1="30" y1="130" x2="372" y2="130" stroke="' + PAL.ink + '" stroke-width="2"/>';
    counts.forEach(function (c, i) {
      var cx = 66 + i * 67;
      drawing += '<rect x="' + (cx - 20) + '" y="' + (130 - 24 * c) + '" width="40" height="' + (24 * c) + '" rx="4" fill="' + (c === 4 ? PAL.warm : PAL.main) + '" stroke="' + PAL.dark + '"/>'
        + mathSvg('', cx, 150, 36 + i, PAL.ink, 14) + mathSvg('', cx, 122 - 24 * c + 10, c, PAL.dark, 13);
    });
    drawing += hebSvg(201, 20, 'כמה זוגות נמכרו מכל מידה', 14);
    ctx.draw(drawing);
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)"><div><b>ממוצע</b>' + bdi('37.625') + '</div><div><b>חציון</b>' + bdi('37') + '</div><div><b>שכיח</b>' + bdi('37') + '</div></div>'
      + '<div style="text-align:center;font:600 13.5px Heebo,sans-serif;margin-top:6px">ממוצע ' + m('37.625') + ' אינו מידה שקיימת. מידות: ' + m('36, 37, 37, 37, 37, 38, 39, 40') + '.</div>');
    ctx.register('modeControls', box);
    var specs = [
      { q: 'מקרה א: חנות נעליים. איזו מידה להזמין הכי הרבה? בחר מדד:', opts: MEASURES, ok: 2, fb: [
        'הממוצע ' + m('37.625') + ' אינו מידה שקיימת, אי אפשר להזמין אותה.',
        'החציון ' + m('37') + ' הוא המידה האמצעית. כאן הוא יוצא כמו השכיח, אבל השאלה היא מה נפוץ, ועליה עונה השכיח.',
        'נכון: שואלים מה נפוץ, והשכיח ' + m('37') + ' חוזר הכי הרבה פעמים.'] },
      { q: 'מקרה ב: הצבעה על מאכלים. פיצה ' + m('9') + ', פסטה ' + m('6') + ', סושי ' + m('4') + '. איזה מדד אפשר לחשב?', opts: MEASURES, ok: 2, fb: [
        'אי אפשר לחבר פיצה לפסטה. אין סכום משמעותי למאכלים, ולכן אין ממוצע.',
        'אי אפשר למיין פיצה, פסטה וסושי מהקטן לגדול, ולכן אין חציון.',
        'נכון: רק השכיח עובד על קטגוריות: פיצה, עם ' + m('9') + ' קולות.'] },
      { q: 'למה בשני המקרים בחרנו שכיח?', opts: ['כי שואלים מה הכי נפוץ, והשכיח הוא הערך שחוזר הכי הרבה', 'כי הממוצע לעולם אינו נכון', 'כי השכיח תמיד שווה לחציון'], ok: 0, fb: [
        'נכון: השכיח עונה על "מה נפוץ" וגם מתאים לקטגוריות.',
        'הממוצע נכון כשיש סכום משמעותי וצריך את הסכום. כאן הוא פשוט אינו עונה על השאלה.',
        'לא תמיד: בנתונים ' + m('1, 2, 2, 9, 9, 9') + ' השכיח ' + m('9') + ' והחציון ' + m('5.5') + '.'] }
    ];
    var firstBtns = [];
    specs.forEach(function (sp, si) {
      var row = rowBox(box, sp.q);
      row.hidden = si > 0;
      secs.push(row);
      var btns = [];
      sp.opts.forEach(function (label, oi) {
        var b = mkBtn(row, label, function () {
          if (si !== stage) return;
          if (oi === sp.ok) {
            btns.forEach(function (x, k) { setPressed(x, k === oi); });
            pressed[si] = oi; stage = si + 1; ctx.sfx('correct');
            ctx.note(sp.fb[oi], 'good');
            if (stage < specs.length) { secs[stage].hidden = false; ctx.later(function () { firstBtns[stage].focus(); }, 50); }
            else ctx.solved();
          } else { ctx.sfx('error'); ctx.note(sp.fb[oi]); }
        }, 'modeOpt' + si + '_' + oi);
        if (sp.opts.length === 3 && si === 2) b.style.flexBasis = '100%';
        btns.push(b);
        if (oi === 0) firstBtns[si] = b;
      });
    });
    ctx.note('שתי שאלות: איזה מדד מתאים, ואז למה. בחר בכפתורים או עם Tab ו־Enter.');
  }

  /* סצנה 3: שתי קבוצות, מחברים סכומים */
  function groupsScene(ctx) {
    var vals = { a: 0, b: 0, c: 0 }, finished = false;
    var drawing = '';
    for (var i = 0; i < 12; i++) drawing += '<circle cx="' + (372 - (i % 6) * 28) + '" cy="' + (36 + Math.floor(i / 6) * 28) + '" r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="2"/>';
    for (var j = 0; j < 8; j++) drawing += '<circle cx="' + (170 - (j % 4) * 28) + '" cy="' + (36 + Math.floor(j / 4) * 28) + '" r="10" fill="' + PAL.warm + '" stroke="#fff" stroke-width="2"/>';
    drawing += hebSvg(302, 108, 'קבוצה א', 14) + mathSvg('', 302, 128, '12 × 18', PAL.dark, 15) + hebSvg(128, 108, 'קבוצה ב', 14) + mathSvg('', 128, 128, '8 × 28', PAL.dark, 15);
    ctx.draw(drawing);
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:1fr 1fr"><div><b>סכום כולל</b><span class="math" dir="ltr" id="grTotal"></span></div><div><b>ממוצע הממוצעים</b><span class="math" dir="ltr">(18 + 28) ÷ 2 = 23 ✗</span></div></div>');
    ctx.register('groupControls', box);
    var defs = [
      { k: 'a', label: 'סכום הדקות של קבוצה א (' + m('12 × 18') + ')', max: 400 },
      { k: 'b', label: 'סכום הדקות של קבוצה ב (' + m('8 × 28') + ')', max: 400 },
      { k: 'c', label: 'ממוצע כל הילדים (סכום חלקי ' + m('20') + ')', max: 60 }
    ];
    var shows = {};
    defs.forEach(function (d) {
      var row = rowBox(box, d.label);
      row.style.direction = 'ltr';
      var val = document.createElement('div');
      val.id = 'gr_' + d.k; val.tabIndex = 0; val.setAttribute('role', 'spinbutton'); val.setAttribute('aria-label', d.label.replace(/[\u2066\u2069]/g, ''));
      val.setAttribute('aria-valuemin', '0'); val.setAttribute('aria-valuemax', String(d.max));
      val.style.cssText = 'min-width:64px;min-height:44px;display:flex;align-items:center;justify-content:center;border:2px solid ' + PAL.line + ';border-radius:12px;font:700 20px Secular One,sans-serif;background:#fff';
      shows[d.k] = val;
      function step(delta) { vals[d.k] = clamp(vals[d.k] + delta, 0, d.max); ctx.sfx('tick'); update(true); }
      [[MINUS + '10', -10], [MINUS + '1', -1]].forEach(function (p) {
        var b = mkBtn(row, p[0], function () { step(p[1]); }); b.setAttribute('aria-label', 'הקטן ב' + (p[1] === -10 ? 'עשרה' : 'אחד'));
      });
      row.appendChild(val);
      [['+1', 1], ['+10', 10]].forEach(function (p) {
        var b = mkBtn(row, p[0], function () { step(p[1]); }); b.setAttribute('aria-label', 'הגדל ב' + (p[1] === 10 ? 'עשרה' : 'אחד'));
      });
      val.addEventListener('keydown', function (ev) {
        var dl = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[ev.key];
        if (!dl) return;
        ev.preventDefault(); step(dl);
      });
    });
    function update(acted) {
      defs.forEach(function (d) { shows[d.k].textContent = String(vals[d.k]); shows[d.k].setAttribute('aria-valuenow', String(vals[d.k])); });
      box.querySelector('#grTotal').textContent = vals.a + ' + ' + vals.b + ' = ' + (vals.a + vals.b);
      var okA = vals.a === 216, okB = vals.b === 224;
      if (okA && okB && vals.c === 22) {
        ctx.note('נכון: ' + m('216 + 224 = 440') + ' דקות, ו־' + m('440 ÷ 20 = 22') + '. הקבוצה הגדולה משפיעה יותר, ולכן לא מחשבים ' + m('23') + '.', 'good');
        if (acted && !finished) { finished = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (vals.c === 23) {
        ctx.note('זה ממוצע הממוצעים. בקבוצה א יש יותר ילדים, ולכן היא משפיעה יותר. מחברים סכומים: ' + m('216 + 224') + ', ואז מחלקים ב־' + m('20') + '.');
      } else if (vals.a === 30 || vals.b === 36) {
        ctx.note('חיברת את מספר הילדים לממוצע. סכום הדקות של קבוצה הוא כמות כפול ממוצע.');
      } else if (!okA) {
        ctx.note('קבוצה א: ' + m('12') + ' ילדים קראו בממוצע ' + m('18') + ' דקות. סכום הדקות הוא ' + m('12 × 18') + '.');
      } else if (!okB) {
        ctx.note('קבוצה ב: ' + m('8') + ' ילדים בממוצע ' + m('28') + ' דקות. סכום הדקות הוא ' + m('8 × 28') + '.');
      } else {
        ctx.note('הסכום הכולל ' + m('440') + ' דקות, ו־' + m('12 + 8 = 20') + ' ילדים. הזן את הממוצע: סכום חלקי כמות.');
      }
    }
    ctx.button('התחל מחדש', function () { vals = { a: 0, b: 0, c: 0 }; update(false); }, { id: 'resetGroups', ghost: true });
    update(false);
  }

  /* סצנה 4: ועדת מדד, התאמת כרטיסים */
  function committeeScene(ctx) {
    var cases = [
      { name: 'מקרה א: מחירי דירות', ok: 1, fb: [
        'הערך ' + m('3200') + ' מושך את הממוצע ל־' + m('1400') + ', גבוה מארבעה מחמשת המחירים.',
        'נכון: החציון ' + m('950') + ' עמיד לערך הקיצוני ' + m('3200') + '.',
        'השכיח ' + m('950') + ' הוא רק חזרה של שני מחירים. השאלה על מחיר טיפוסי, והחציון מסדר את כל המחירים.'] },
      { name: 'מקרה ב: סך כל התרומות', ok: 0, fb: [
        'נכון: ממוצע כפול כמות נותן את הסכום הכולל.',
        'החציון אינו מאפשר לשחזר סכום. רק ממוצע כפול כמות נותן סכום כולל.',
        'השכיח הוא הערך הנפוץ ואינו קשור לסכום כולל.'] },
      { name: 'מקרה ג: מידת חולצה נפוצה', ok: 2, fb: [
        'ממוצע של מידות יוצא מספר שאולי אין כזו מידה. מחפשים את הנפוצה.',
        'החציון הוא המידה האמצעית, לא הנפוצה ביותר.',
        'נכון: מה שנפוץ הוא שכיח.'] }
    ];
    var assigned = [-1, -1, -1], sel = 0, finished = false, cardBtns = [], caseBtns = [], cx = [67, 201, 335];
    var drawing = '';
    cases.forEach(function (c, i) {
      drawing += '<g id="slot' + i + '" tabindex="0" role="button" aria-label="' + c.name + '. אנטר או חיצים בוחרים את המקרה" style="cursor:pointer">'
        + '<rect id="slotRect' + i + '" x="12" y="' + (14 + i * 64) + '" width="378" height="56" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + hebSvg(201, 38 + i * 64, c.name, 14) + hebSvg(201, 58 + i * 64, '', 14, 'slotTxt' + i) + '</g>';
    });
    MEASURES.forEach(function (n, k) {
      drawing += '<g id="card' + k + '" tabindex="0" role="button" aria-label="כרטיס ' + n + '. אנטר מציב אותו במקרה הנבחר" style="cursor:grab">'
        + '<rect x="' + (cx[k] - 55) + '" y="220" width="110" height="56" rx="10" fill="' + PAL.warmSoft + '" stroke="' + PAL.warm + '" stroke-width="2"/>' + hebSvg(cx[k], 254, n, 16) + '</g>';
    });
    ctx.draw(drawing);
    var box = ctx.extra('<div style="font:600 13.5px Heebo,sans-serif;line-height:1.6;text-align:center">מחירי דירות באלפי ₪: ' + m('900, 950, 950, 1000, 3200') + '. סכום ' + m('7000') + ', ממוצע ' + m('1400') + ', חציון ' + m('950') + '.<br>מקרה ב: יודעים את התרומה הממוצעת ואת מספר התלמידים, ורוצים את הסכום הכולל.<br>מקרה ג: איזו מידת חולצה להזמין הכי הרבה.</div>');
    ctx.register('committeeControls', box);
    var caseRow = rowBox(box, 'בחר מקרה:');
    cases.forEach(function (c, i) { caseBtns.push(mkBtn(caseRow, 'מקרה ' + ['א', 'ב', 'ג'][i], function () { sel = i; update(); }, 'caseBtn' + i)); });
    var cardRow = rowBox(box, 'ואז בחר כרטיס מדד:');
    MEASURES.forEach(function (n, k) { cardBtns.push(mkBtn(cardRow, n, function () { place(sel, k); }, 'cardBtn' + k)); });
    function nextOpen() { for (var q = 0; q < 3; q++) { if (assigned[q] < 0) return q; } return sel; }
    function place(ci, k) {
      if (assigned[ci] >= 0) { ctx.note('מקרה ' + ['א', 'ב', 'ג'][ci] + ' כבר הותאם. בחר מקרה אחר.'); return; }
      var c = cases[ci];
      if (k === c.ok) {
        assigned[ci] = k; ctx.sfx('correct'); sel = nextOpen(); ctx.note(c.fb[k], 'good');
        if (assigned.every(function (v) { return v >= 0; }) && !finished) { finished = true; ctx.solved(); }
      } else { ctx.sfx('error'); ctx.note(c.fb[k]); }
      update();
    }
    function update() {
      cases.forEach(function (c, i) {
        ctx.el('slotRect' + i).setAttribute('fill', assigned[i] >= 0 ? PAL.goodSoft : (i === sel ? PAL.warmSoft : '#fff'));
        ctx.el('slotRect' + i).setAttribute('stroke', i === sel ? PAL.warm : PAL.line);
        ctx.el('slotTxt' + i).textContent = assigned[i] >= 0 ? MEASURES[assigned[i]] + ' ✓' : 'גרור לכאן כרטיס';
        setPressed(caseBtns[i], i === sel);
      });
    }
    cases.forEach(function (c, i) {
      var sn = ctx.el('slot' + i);
      sn.addEventListener('click', function () { sel = i; update(); });
      sn.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); sel = i; update(); return; }
        var d = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[ev.key];
        if (!d) return;
        ev.preventDefault(); var t = (i + d + 3) % 3; sel = t; update(); ctx.el('slot' + t).focus();
      });
    });
    MEASURES.forEach(function (n, k) {
      var cn = ctx.el('card' + k), sx = 0, sy = 0, lx = 0, ly = 0, moved = false;
      cn.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); place(sel, k); return; }
        var d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
        if (!d) return;
        ev.preventDefault(); ctx.el('card' + ((k + d + 3) % 3)).focus();
      });
      ctx.drag(cn, {
        start: function (x, y) { sx = lx = x; sy = ly = y; moved = false; },
        move: function (x, y) { lx = x; ly = y; moved = Math.hypot(x - sx, y - sy) > 8; cn.setAttribute('transform', 'translate(' + (x - sx) + ' ' + (y - sy) + ')'); },
        end: function () {
          cn.removeAttribute('transform');
          if (!moved) { place(sel, k); return; }
          if (ly < 14 || ly > 206) { ctx.note('גרור את הכרטיס אל אחד משלושת המקרים, או השתמש בכפתורים.'); return; }
          var ci = clamp(Math.floor((ly - 14) / 64), 0, 2);
          sel = ci; place(ci, k);
        }
      });
    });
    ctx.button('התחל מחדש', function () { assigned = [-1, -1, -1]; sel = 0; update(); ctx.note('בחר מקרה, ואז כרטיס מדד.'); }, { id: 'resetCommittee', ghost: true });
    update(); ctx.note('שלושה מקרים ושלושה כרטיסים. גרור, או בחר מקרה וכרטיס בכפתורים, או השתמש ב־Tab, חיצים ו־Enter.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'איזה מדד מתאים?', sub: 'לפני שמחשבים, שואלים מה רוצים לדעת. אחר כך בוחרים ממוצע, חציון או שכיח.',
      tip: 'שלום, אני אליהו. לפני שמחשבים שואלים: מה רוצים לדעת על הנתונים?',
      emoji: '🗂️', eq: m('110 ÷ 5 = 22'), note: 'זמני המתנה: ' + m('14, 15, 15, 17, 49') + '. סכום ' + m('110') + ', ממוצע ' + m('22') + ', חציון ' + m('15') + '. החציון מתאר זמן רגיל.',
      cue: 'מוכן לתיק המקרים?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'ערך קיצוני', sub: 'ארבעה נתונים קבועים וחמישי x. שנה את x בגרירה, בכפתורי + ו־' + MINUS + ', או במקלדת: חיצים באחד ו־PageUp ו־PageDown בחמש. הגע ל־' + m('50') + ' ומעלה ובחר מדד.',
      tip: 'הזז את x ימינה והשווה בין הממוצע לחציון.',
      aspect: [WIDTH, 240], alt: 'ציר מספרים מאפס עד שישים עם ארבעה נתונים קבועים ונתון חמישי נייד, וסמנים לממוצע ולחציון',
      cue: 'הזז את x ל־50 ומעלה ובחר את המדד הטיפוסי', cueDone: 'החציון מתאר זמן טיפוסי. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'outControls', text: 'לחץ על כפתור פלוס או גרור את הנקודה, והשווה ממוצע וחציון.' }, setup: outlierScene
    },
    {
      mode: 'quiz', tA: 'משכורת טיפוסית', sub: 'משכורות באלפי ₪: ' + m('8, 9, 9, 10, 64') + '. איזה ערך מתאר טוב עובד טיפוסי?',
      tip: 'בדוק אם נתון אחד קיצוני מושך את הממוצע.', btn: 'המשך ←', win: 'נכון. החציון עמיד לערך הקיצוני.', wrongSay: 'חפש מדד מרכז שאינו נמשך אחרי נתון קיצוני.',
      opts: [
        { t: 'החציון, ' + m('9'), c: true, f: 'נכון: אחרי מיון, האמצעי הוא ' + m('9') + '. המשכורת ' + m('64') + ' לא מזיזה אותו.' },
        { t: 'הממוצע, ' + m('20'), f: 'הערך ' + m('64') + ' מושך את הממוצע ל־' + m('100 ÷ 5 = 20') + ', גבוה מכמעט כל המשכורות.' },
        { t: 'הטווח, ' + m('56'), f: 'הטווח ' + m('64 − 8 = 56') + ' מודד פיזור, לא מרכז.' },
        { t: 'הערך ' + m('64'), f: 'זה נתון קיצוני של עובד אחד, ולא מה שטיפוסי.' }
      ], hints: ['ארבע משכורות קרובות ואחת רחוקה מאוד.', 'מיינו ובחרו את האמצעי.', 'ברשימה ' + m('8, 9, 9, 10, 64') + ' הנתון השלישי הוא האמצעי.']
    },
    {
      mode: 'scene', tA: 'שכיח: מה נפוץ', sub: 'מידות נעליים והצבעה על מאכלים. בחר בכפתורים או עם Tab ו־Enter; החיצים וה־Tab עוברים בין הכפתורים.',
      tip: 'שכיח הוא מה שחוזר הכי הרבה. הוא מתאים גם כשאין מספרים.',
      aspect: [WIDTH, 164], alt: 'עמודות של מכירת נעליים במידות שלושים ושש עד ארבעים: במידה שלושים ושבע נמכרו ארבעה זוגות ובשאר מידה אחת',
      cue: 'ענה על שלוש השאלות בכפתורים', cueDone: 'סיווגת ונימקת. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'modeControls', text: 'שאל מה בדיוק רוצים לדעת: מה נפוץ, או מה באמצע?' }, setup: modeScene
    },
    {
      mode: 'quiz', tA: 'מתי אין טעם בממוצע', sub: 'באיזה מקרה אין טעם לחשב ממוצע?',
      tip: 'ממוצע דורש סכום משמעותי.', btn: 'המשך ←', win: 'נכון. לטעמים אין סכום, ולכן בוחרים שכיח.', wrongSay: 'חפש נתון שאינו מספר שאפשר לחבר.',
      opts: [
        { t: 'טעמי גלידה מועדפים', c: true, f: 'נכון: טעמים הם קטגוריות. אין סכום משמעותי, ולכן בוחרים שכיח.' },
        { t: 'גבהי תלמידים', f: 'גבהים הם מספרים שאפשר לחבר, ולכן ממוצע מתאים.' },
        { t: 'ציוני מבחן', f: 'ציונים הם מספרים, ואפשר לחבר אותם ולחלק בכמותם.' },
        { t: 'זמני ריצה', f: 'זמנים הם מספרים, ולכן גם בהם אפשר לחשב ממוצע.' }
      ], hints: ['נסה לחבר את הנתונים בכל מקרה.', 'האם אפשר לחבר "וניל" ל"שוקולד"?', 'רק בטעמים אין סכום.']
    },
    {
      mode: 'scene', tA: 'שתי קבוצות', sub: m('12') + ' ילדים קראו בממוצע ' + m('18') + ' דקות ו־' + m('8') + ' בממוצע ' + m('28') + '. הזן ערכים בכפתורי + ו־' + MINUS + ' או במקלדת: חיצים באחד, PageUp ו־PageDown בעשרה.',
      tip: 'מחברים סכומים של דקות. לא מחשבים ממוצע של שני ממוצעים.',
      aspect: [WIDTH, 142], alt: 'עשרים עיגולים: שנים עשר בקבוצה א ושמונה בקבוצה ב',
      cue: 'מצא סכום לכל קבוצה ואת הממוצע הכולל', cueDone: 'הממוצע הכולל ' + m('22') + '. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'groupControls', text: 'סכום דקות של קבוצה הוא כמות כפול ממוצע.' }, setup: groupsScene
    },
    {
      mode: 'quiz', tA: 'ממוצע הכיתה', sub: m('6') + ' בנות בממוצע ' + m('80') + ' ו־' + m('4') + ' בנים בממוצע ' + m('90') + '. מה הממוצע של כולם?',
      tip: 'חבר סכומים, לא ממוצעים.', btn: 'המשך ←', win: 'מצוין. חיברת סכומים וחילקת בכולם.', wrongSay: 'הקבוצות לא שוות בגודלן. צריך סכום כולל.',
      opts: [
        { t: m('84'), c: true, f: 'נכון: ' + m('6 · 80 + 4 · 90 = 480 + 360 = 840') + ', ואז ' + m('840 ÷ 10 = 84') + '.' },
        { t: m('85'), f: 'חישבת ממוצע של שני ממוצעים. הקבוצה הגדולה משפיעה יותר.' },
        { t: m('840'), f: 'זה סכום הציונים. צריך לחלק אותו בכמות כולם, ' + m('10') + '.' },
        { t: m('80'), f: 'בחרת רק את הקבוצה הגדולה. הבנים מעלים את הממוצע.' }
      ], hints: ['לכל קבוצה חשב סכום ציונים.', m('6 · 80') + ' ועוד ' + m('4 · 90') + '.', 'חלק את הסכום ב־' + m('10') + ' תלמידים.']
    },
    {
      mode: 'scene', tA: 'ועדת מדד', sub: 'התאם לכל מקרה כרטיס מדד: גרור כרטיס, או בחר מקרה וכרטיס בכפתורים, או השתמש ב־Tab, בחיצים וב־Enter.',
      tip: 'שאל מה צריך: סכום, ערך טיפוסי מול קיצוני, או מה נפוץ.',
      aspect: [WIDTH, 290], alt: 'שלושה מקרים ושלושה כרטיסי מדד: ממוצע, חציון ושכיח, להתאמה בגרירה, בכפתורים או במקלדת',
      cue: 'התאם נכון את שלושת המקרים', cueDone: 'שלושה זיווגים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'committeeControls', text: 'בחר מקרה בכפתור ואז כרטיס מדד.' }, setup: committeeScene
    },
    {
      mode: 'quiz', tA: 'זמן רגיל בתור', sub: 'זמני המתנה: ' + m('14, 15, 15, 17, 49') + '. מהו החציון, והאם הוא מתאר טוב זמן רגיל?',
      tip: 'מיין קודם, ואז קח את האמצעי.', btn: 'לסיכום ←', win: 'נכון. החציון ' + m('15') + ' מתאר זמן רגיל.', wrongSay: 'מיין את הנתונים ובחר את הנתון האמצעי.',
      opts: [
        { t: m('15'), c: true, f: 'נכון: הנתון האמצעי הוא ' + m('15') + '. הערך ' + m('49') + ' לא מזיז אותו.' },
        { t: m('22'), f: 'זה הממוצע ' + m('110 ÷ 5') + ', שהערך ' + m('49') + ' מושך למעלה.' },
        { t: m('17'), f: 'זה הנתון הרביעי ברשימה, לא האמצעי. מרכז חמישה נתונים הוא השלישי.' },
        { t: m('49'), f: 'זה הערך הקיצוני, לא חציון.' }
      ], hints: ['ברשימה חמישה נתונים, והחציון הוא האמצעי.', 'הרשימה כבר ממוינת.', 'הנתון השלישי הוא החציון.']
    },
    {
      mode: 'finish', tA: 'סיימת: בחירת מדד', sub: 'ממוצע לסכום, חציון מול ערך קיצוני, שכיח לנפוץ ולקטגוריות.',
      tip: 'כל הכבוד. לפני חישוב שאל מה רוצים לדעת.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'שואלים מה רוצים לדעת, ורק אחר כך בוחרים מדד.',
      formula: 'ממוצע: כשצריך סכום. חציון: כשיש ערך קיצוני. שכיח: כשחשוב מה נפוץ או כשהנתונים קטגוריות.'
    }
  ];

  var BONUS_CASES = [
    { q: 'משכורות באלפי ₪, איזה מדד מתאר עובד טיפוסי?', d: [30, 32, 34, 36, 148], ans: 1, why: 'הערך 148 קיצוני, והחציון עמיד לו.' },
    { q: 'מה ספורט האהוב על התלמידים? כדורגל 11, כדורסל 7, שחייה 5', d: null, ans: 2, why: 'קטגוריות: אין סכום, ולכן שכיח.' },
    { q: 'חמש מתנות במחיר ממוצע 40. כמה עולות כולן?', d: [38, 40, 42, 40, 40], ans: 0, why: 'צריך סכום, ולכן ממוצע כפול כמות.' },
    { q: 'איזו מידת נעל להזמין הכי הרבה?', d: [34, 35, 35, 35, 36, 37], ans: 2, why: 'שואלים מה נפוץ, ולכן שכיח.' },
    { q: 'שכר דירה בשקלים, איזה מדד מתאר דירה רגילה?', d: [3000, 3200, 3200, 3400, 9800], ans: 1, why: 'הערך 9800 קיצוני, והחציון עמיד לו.' },
    { q: 'ציוני כיתה סימטריים וללא ערך קיצוני, ורוצים חלוקה שווה של סך הנקודות.', d: [70, 75, 80, 85, 90], ans: 0, why: 'חלוקה שווה של סכום היא ממוצע.' }
  ];
  var BONUS_GROUPS = [[3, 10, 2, 20], [4, 70, 6, 80], [5, 12, 5, 18], [2, 50, 8, 60], [6, 15, 4, 25], [9, 20, 1, 30]];

  window.NoamGame.boot({
    slug: 'choosing-measure-of-center-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חציון מול ערך קיצוני', math: '9' },
      { step: 4, name: 'שכיח לקטגוריות', math: '37' },
      { step: 6, name: 'ממוצע של שתי קבוצות', math: '840 ÷ 10 = 84' },
      { step: 8, name: 'זמן רגיל בחציון', math: '15' }
    ],
    bonus: {
      label: 'מחולל מקרים', closeLabel: 'סגור את המחולל', hint: 'קבל מקרה חדש: בחר מדד או חשב ממוצע של שתי קבוצות.',
      setup: function (box, ctx) {
        var order = 0, cur = null, guess = 0, sel = [];
        var top = document.createElement('div'); top.style.cssText = 'font:700 16px Heebo,sans-serif;text-align:center;line-height:1.6';
        var info = document.createElement('div'); info.style.cssText = 'text-align:center;margin-top:6px;font:600 14px Heebo,sans-serif;line-height:1.6';
        var area = document.createElement('div');
        var out = document.createElement('div'); out.setAttribute('role', 'status'); out.setAttribute('aria-live', 'polite'); out.style.cssText = 'text-align:center;margin-top:8px;font:700 14px Heebo,sans-serif;line-height:1.6';
        var roll = rowBox(box, '');
        box.insertBefore(top, roll); box.insertBefore(info, roll); box.insertBefore(area, roll); box.insertBefore(out, roll);
        mkBtn(roll, 'מקרה חדש ↻', function () { ctx.sfx('click'); next(); }, 'bonusRoll');
        function rowsOf() { return rowBox(area, ''); }
        function next() {
          var total = BONUS_CASES.length + BONUS_GROUPS.length;
          order = (order + 1 + Math.floor(Math.random() * (total - 1))) % total;
          area.innerHTML = ''; out.textContent = ''; guess = 0; sel = [];
          if (order < BONUS_CASES.length) ctxCase(BONUS_CASES[order]); else groupCase(BONUS_GROUPS[order - BONUS_CASES.length]);
        }
        function ctxCase(c) {
          cur = c;
          top.innerHTML = c.q;
          var stats = '';
          if (c.d) stats = 'נתונים: ' + m(c.d.join(', ')) + '. סכום ' + m(String(totalOf(c.d))) + ', ממוצע ' + m(showNumber(totalOf(c.d) / c.d.length)) + ', חציון ' + m(String(medianOf(c.d))) + '.';
          else stats = 'אין כאן סכום משמעותי.';
          info.innerHTML = '';
          var row = rowsOf();
          MEASURES.forEach(function (n, k) {
            var b = mkBtn(row, n, function () {
              sel.forEach(function (x, i) { setPressed(x, i === k); });
              if (k === c.ans) { out.style.color = PAL.good; out.innerHTML = 'נכון! ' + c.why.replace(/\d+/g, function (t) { return m(t); }) + ' ' + stats; ctx.sfx('correct'); }
              else { out.style.color = '#b91c1c'; out.innerHTML = 'לא מתאים: ' + (k === 0 ? 'הממוצע נמשך אחרי ערכים קיצוניים ודורש סכום משמעותי.' : k === 1 ? 'החציון הוא המידה האמצעית ואינו נותן סכום או ערך נפוץ.' : 'השכיח עונה על מה נפוץ, ולא על סכום או על המרכז.') + ' ' + stats; ctx.sfx('error'); }
            }, 'bonusM' + k);
            sel.push(b);
          });
        }
        function groupCase(g) {
          var s1 = g[0] * g[1], s2 = g[2] * g[3], ans = (s1 + s2) / (g[0] + g[2]);
          top.innerHTML = m(String(g[0])) + ' ילדים בממוצע ' + m(String(g[1])) + ', ו־' + m(String(g[2])) + ' ילדים בממוצע ' + m(String(g[3])) + '. מה הממוצע של כולם?';
          info.innerHTML = 'הזן את הממוצע בכפתורים או בחיצים אחרי שלחצת על הערך.';
          var row = rowsOf(); row.style.direction = 'ltr';
          var val = document.createElement('div'); val.tabIndex = 0; val.setAttribute('role', 'spinbutton'); val.setAttribute('aria-label', 'הממוצע של כולם'); val.setAttribute('aria-valuenow', '0');
          val.style.cssText = 'min-width:64px;min-height:44px;display:flex;align-items:center;justify-content:center;border:2px solid ' + PAL.line + ';border-radius:12px;font:700 20px Secular One,sans-serif;background:#fff';
          function show() { val.textContent = String(guess); val.setAttribute('aria-valuenow', String(guess)); }
          function step(d) { guess = clamp(guess + d, 0, 200); show(); }
          mkBtn(row, MINUS + '10', function () { step(-10); }).setAttribute('aria-label', 'הקטן בעשרה');
          mkBtn(row, MINUS + '1', function () { step(-1); }).setAttribute('aria-label', 'הקטן באחד');
          row.appendChild(val);
          mkBtn(row, '+1', function () { step(1); }).setAttribute('aria-label', 'הגדל באחד');
          mkBtn(row, '+10', function () { step(10); }).setAttribute('aria-label', 'הגדל בעשרה');
          val.addEventListener('keydown', function (ev) {
            var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[ev.key];
            if (!d) return;
            ev.preventDefault(); step(d);
          });
          mkBtn(row, 'בדוק', function () {
            var sums = m(g[0] + ' · ' + g[1] + ' = ' + s1) + ', ' + m(g[2] + ' · ' + g[3] + ' = ' + s2) + ', ' + m((s1 + s2) + ' ÷ ' + (g[0] + g[2]) + ' = ' + ans);
            if (guess === ans) { out.style.color = PAL.good; out.innerHTML = 'נכון! ' + sums; ctx.sfx('correct'); }
            else { out.style.color = '#b91c1c'; out.innerHTML = 'לא מדויק. מחברים סכומים, לא ממוצעים: ' + sums; ctx.sfx('error'); }
          }, 'bonusCheck');
          show();
        }
        next();
      }
    }
  });
}());
