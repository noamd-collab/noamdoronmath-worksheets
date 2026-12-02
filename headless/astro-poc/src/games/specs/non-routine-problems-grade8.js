/** בעיות לא שגרתיות: קוראים, מנסים מקרה קטן, בוחרים אסטרטגיה, בודקים ומנמקים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var WIDTH = 402;
  var BTN = 'min-height:44px;min-width:44px;padding:6px 10px;border:2px solid ' + PAL.main + ';border-radius:12px;background:#fff;color:' + PAL.dark + ';font:700 14px Heebo,sans-serif;cursor:pointer';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(v) { return '<bdi class="math" dir="ltr">' + v + '</bdi>'; }
  function showNumber(v) { return String(Math.round(v * 100) / 100); }
  function randomInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function mathSvg(id, x, y, text, colour, size) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" text-anchor="middle" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text) {
    return '<text x="' + x + '" y="' + y + '" font-family="Heebo, sans-serif" font-size="15" font-weight="700" text-anchor="middle" fill="' + PAL.ink + '">' + text + '</text>';
  }
  function axisMarkup(max, y, tickStep) {
    var out = '<line x1="50" y1="' + y + '" x2="352" y2="' + y + '" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (var tick = 0; tick <= max; tick += tickStep) {
      var tickX = 50 + 302 * tick / max;
      out += '<line x1="' + tickX + '" y1="' + (y - 5) + '" x2="' + tickX + '" y2="' + (y + 5) + '" stroke="' + PAL.ink + '"/>' + mathSvg('', tickX, y + 22, tick, PAL.ink, 13);
    }
    return out;
  }
  function sliderMarkup(id, label, max) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="0" style="cursor:grab">'
      + '<rect x="-30" y="-30" width="60" height="60" rx="10" fill="transparent"/>'
      + '<circle class="dotFace" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>' + mathSvg(id + 'Value', 0, 30, '', PAL.dark, 15) + '</g>';
  }
  function wireSliderKeys(handle, getValue, setValue, maximum) {
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5 }[event.key];
      if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setValue(event.key === 'Home' ? 0 : maximum); return; }
      if (!delta) return;
      event.preventDefault(); setValue(getValue() + delta);
    });
  }
  /** מונה עם כפתורי + ו־− בגדלים שונים. */
  function stepHtml(id, label, deltas) {
    var neg = '', pos = '', i;
    for (i = deltas.length - 1; i >= 0; i--) neg += '<button type="button" data-d="' + (-deltas[i]) + '" aria-label="הקטן את ' + label + ' ב־' + deltas[i] + '" style="' + BTN + '">−' + deltas[i] + '</button>';
    for (i = 0; i < deltas.length; i++) pos += '<button type="button" data-d="' + deltas[i] + '" aria-label="הגדל את ' + label + ' ב־' + deltas[i] + '" style="' + BTN + '">+' + deltas[i] + '</button>';
    return '<div class="stepRow" id="' + id + 'Row" dir="ltr" style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:8px">'
      + '<span dir="rtl" style="font:700 14px Heebo,sans-serif">' + label + '</span>' + neg
      + '<bdi class="math" dir="ltr" id="' + id + '" aria-live="polite" style="min-width:44px;text-align:center;font:700 18px Secular One,sans-serif">0</bdi>' + pos + '</div>';
  }
  function wireStep(root, id, getValue, setValue) {
    var row = root.querySelector('#' + id + 'Row');
    var buttons = row.querySelectorAll('button');
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () { setValue(getValue() + Number(b.getAttribute('data-d'))); });
    });
  }
  /** בורר אסטרטגיה: אחת נכונה, ולכל אחת משוב. */
  function stratHtml(options) {
    var html = '<div class="sceneStrip" style="display:block"><b>איזו אסטרטגיה בחרת?</b><div role="group" aria-label="בחירת אסטרטגיה" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:6px">';
    options.forEach(function (o, i) {
      html += '<button type="button" class="stratBtn" data-i="' + i + '" aria-pressed="false" style="' + BTN + '">' + o.t + '</button>';
    });
    return html + '</div></div>';
  }
  function wireStrat(root, options, onPick) {
    var buttons = root.querySelectorAll('.stratBtn');
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.getAttribute('data-i'));
        Array.prototype.forEach.call(buttons, function (x) { x.setAttribute('aria-pressed', String(x === b)); x.style.background = x === b ? PAL.warmSoft : '#fff'; });
        onPick(options[i]);
      });
    });
  }

  /* ---------- סצנה 1: שחזור נתון חסר ---------- */
  function missingScene(ctx) {
    var xVal = 0, stratOk = false, done = false;
    var strats = [
      { t: 'סכום דרוש פחות ידועים', ok: true, f: 'נכון: קודם הסכום שחמישה נתונים צריכים לתת, ואז מחסירים את הידועים.' },
      { t: 'ניחוש וקרוב לממוצע', ok: false, f: 'ניחוש בלי נימוק לא בודק כלום. הממוצע ידוע, ולכן אפשר לחשב את הסכום הדרוש.' },
      { t: 'ממוצע הנתונים הידועים', ok: false, f: 'ממוצע הידועים אינו ממוצע של כולם. הנתון החסר משנה את הסכום.' }
    ];
    var drawing = axisMarkup(30, 150, 5) + hebSvg(201, 24, 'ארבעה נתונים ידועים ונתון אחד חסר');
    [6, 9, 12, 15].forEach(function (v) {
      var px = 50 + 302 * v / 30;
      drawing += '<line x1="' + px + '" x2="' + px + '" y1="85" y2="150" stroke="' + PAL.line + '" stroke-dasharray="3 3"/><circle cx="' + px + '" cy="85" r="7" fill="' + PAL.dark + '"/>' + mathSvg('', px, 68, v, PAL.dark, 15);
    });
    drawing += sliderMarkup('missX', 'הנתון החסר איקס; חיצים משנים באחד ומקשי עמוד בחמש', 30)
      + '<line x1="50" x2="352" y1="240" y2="240" stroke="' + PAL.line + '"/><path id="meanMark" d="M0 -9 L7 3 L-7 3 Z" fill="' + PAL.warm + '"/>' + hebSvg(201, 270, 'הממוצע המחושב (בין אפס לשלושים)');
    ctx.draw(drawing);
    var handle = ctx.el('missX');
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:1fr 1fr"><div><b>סכום ידועים</b>' + bdi('6 + 9 + 12 + 15 = 42') + '</div><div><b>ממוצע בזמן אמת</b><span id="meanLive" class="math" dir="ltr"></span></div></div>'
      + stepHtml('missStep', 'הנתון החסר', [1]) + stratHtml(strats));
    ctx.register('missControls', box);
    function paint(acted) {
      var mean = (42 + xVal) / 5;
      handle.setAttribute('transform', 'translate(' + (50 + 302 * xVal / 30) + ' 150)');
      handle.setAttribute('aria-valuenow', xVal);
      handle.setAttribute('aria-valuetext', 'איקס ' + m(String(xVal)));
      ctx.el('missXValue').textContent = 'x = ' + xVal;
      ctx.el('meanMark').setAttribute('transform', 'translate(' + (50 + 302 * clamp(mean, 0, 30) / 30) + ' 240)');
      box.querySelector('#meanLive').textContent = '(42 + ' + xVal + ') ÷ 5 = ' + showNumber(mean);
      box.querySelector('#missStep').textContent = String(xVal);
      if (xVal === 13) {
        ctx.note('נבדק: ' + m('42 + 13 = 55') + ' ו־' + m('55 ÷ 5 = 11') + '. הממוצע מתאים.' + (stratOk ? '' : ' עכשיו בחר את האסטרטגיה שהובילה אליך.'), 'good');
        if (acted && stratOk && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (xVal === 11) {
        ctx.note('כאן ' + m('x = 11') + ' הוא הממוצע עצמו, אבל הסכום הוא ' + m('53') + ' והממוצע ' + m('10.6') + '. הממוצע המבוקש ' + m('11') + ' דורש סכום ' + m('55') + '.');
      } else { ctx.note('הסכום הדרוש הוא ' + m('5 · 11 = 55') + '. כרגע הסכום ' + m(String(42 + xVal)) + ' והממוצע ' + m(showNumber(mean)) + '.'); }
    }
    function setX(v) { xVal = clamp(Math.round(v), 0, 30); ctx.sfx('tick'); paint(true); }
    wireSliderKeys(handle, function () { return xVal; }, setX, 30);
    wireStep(box, 'missStep', function () { return xVal; }, setX);
    ctx.drag(handle, { move: function (x) { setX((x - 50) * 30 / 302); } });
    wireStrat(box, strats, function (o) {
      stratOk = o.ok; ctx.note(o.f, o.ok ? 'good' : undefined); if (o.ok) paint(true);
    });
    ctx.button('התחל מחדש', function () { xVal = 0; paint(false); }, { id: 'resetMissing', ghost: true });
    paint(false);
  }

  /* ---------- סצנה 2: לוח שתי קוביות ---------- */
  function diceScene(ctx) {
    var marked = {}, cursor = '1-1', stratOk = false, done = false, painting = false, paintMode = true, skipClick = false;
    var strats = [
      { t: 'ספירה מסודרת במשלים', ok: true, f: 'נכון: מכפלה אי-זוגית רק כששני המספרים אי-זוגיים, ואת אלה קל לספור.' },
      { t: 'ניחוש חצי חצי', ok: false, f: 'חצי חצי הוא ניחוש. זוגי ואי-זוגי אינם שווי סיכוי במכפלה.' },
      { t: 'ספירת שורה אחת והכפלה', ok: false, f: 'שורה אחת אינה מייצגת את כל הלוח: בשורות אי-זוגיות יש פחות מכפלות זוגיות.' }
    ];
    ctx.draw('<rect x="6" y="6" width="390" height="40" rx="10" fill="' + PAL.soft + '"/>' + hebSvg(201, 32, 'מסמנים כל תא שבו המכפלה זוגית'));
    var cells = '<div id="diceGrid" style="display:grid;grid-template-columns:28px repeat(6,44px);gap:3px;justify-content:center;touch-action:manipulation" dir="ltr"><span></span>';
    var r, c;
    for (c = 1; c <= 6; c++) cells += '<span class="math" style="text-align:center;font:700 14px Secular One,sans-serif">' + c + '</span>';
    for (r = 1; r <= 6; r++) {
      cells += '<span class="math" style="text-align:center;line-height:44px;font:700 14px Secular One,sans-serif">' + r + '</span>';
      for (c = 1; c <= 6; c++) {
        cells += '<button type="button" class="dc" data-k="' + r + '-' + c + '" data-r="' + r + '" data-c="' + c + '" aria-pressed="false" aria-label="קובייה ראשונה ' + r + ', קובייה שנייה ' + c + ', מכפלה ' + (r * c) + '" style="min-width:44px;min-height:44px;border:2px solid ' + PAL.line + ';border-radius:8px;background:#fff;color:' + PAL.ink + ';font:700 15px Secular One,sans-serif;cursor:pointer;padding:0">' + (r * c) + '</button>';
      }
    }
    cells += '</div>';
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:1fr 1fr"><div><b>סומנו נכון</b><span id="okCount" class="math" dir="ltr"></span></div><div><b>סומנו בטעות</b><span id="badCount" class="math" dir="ltr"></span></div></div>' + cells + stratHtml(strats));
    ctx.register('diceControls', box);
    var buttons = box.querySelectorAll('.dc');
    function counts() {
      var good = 0, bad = 0;
      Array.prototype.forEach.call(buttons, function (b) {
        if (!marked[b.getAttribute('data-k')]) return;
        if ((Number(b.getAttribute('data-r')) * Number(b.getAttribute('data-c'))) % 2 === 0) good++; else bad++;
      });
      return { good: good, bad: bad };
    }
    function paint(acted) {
      Array.prototype.forEach.call(buttons, function (b) {
        var on = !!marked[b.getAttribute('data-k')];
        b.setAttribute('aria-pressed', String(on));
        b.style.background = on ? PAL.warm : '#fff';
        b.style.outlineOffset = '2px';
      });
      var n = counts();
      box.querySelector('#okCount').textContent = String(n.good);
      box.querySelector('#badCount').textContent = String(n.bad);
      if (n.good === 27 && n.bad === 0) {
        ctx.note('סומנו ' + m('27') + ' תאים. בספירה במשלים: אי-זוגית רק ב־' + m('3 · 3 = 9') + ' תאים, ולכן ' + m('36 − 9 = 27') + '.' + (stratOk ? '' : ' בחר עכשיו את האסטרטגיה.'), 'good');
        if (acted && stratOk && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (n.bad > 0) {
        ctx.note('יש ' + m(String(n.bad)) + ' תאים שסומנו בטעות: מכפלה אי-זוגית. בדוק אם שני הגורמים אי-זוגיים.');
      } else { ctx.note('סומנו ' + m(String(n.good)) + ' מתוך ' + m('27') + '. עבור שורה אחרי שורה כדי לא לפספס מקרים.'); }
    }
    function setCell(k, on) { marked[k] = on; ctx.sfx('tick'); paint(true); }
    function toggle(k) { cursor = k; setCell(k, !marked[k]); }
    Array.prototype.forEach.call(buttons, function (b) {
      var k = b.getAttribute('data-k'), rr = Number(b.getAttribute('data-r')), cc = Number(b.getAttribute('data-c'));
      b.addEventListener('focus', function () { cursor = k; });
      b.addEventListener('click', function () { if (skipClick) { skipClick = false; return; } toggle(k); });
      b.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType !== 'mouse') return;
        skipClick = true; painting = true; cursor = k; paintMode = !marked[k]; setCell(k, paintMode);
      });
      b.addEventListener('keydown', function (ev) {
        var d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[ev.key];
        if (!d) return;
        ev.preventDefault();
        var nr = clamp(rr + d[0], 1, 6), nc = clamp(cc + d[1], 1, 6);
        box.querySelector('[data-k="' + nr + '-' + nc + '"]').focus();
      });
    });
    function onMove(ev) {
      if (!painting) return;
      var el = document.elementFromPoint(ev.clientX, ev.clientY);
      if (el && el.classList && el.classList.contains('dc')) {
        var k = el.getAttribute('data-k');
        if (!!marked[k] !== paintMode) setCell(k, paintMode);
      }
    }
    function onUp() { painting = false; }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    ctx.onTeardown(function () { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); });
    wireStrat(box, strats, function (o) { stratOk = o.ok; ctx.note(o.f, o.ok ? 'good' : undefined); if (o.ok) paint(true); });
    ctx.button('סמן תא', function () { toggle(cursor); }, { id: 'markCell', ghost: true });
    ctx.button('נקה', function () { marked = {}; paint(false); }, { id: 'clearCells', ghost: true });
    paint(false);
  }

  /* ---------- סצנה 3: ביטויים שקולים ---------- */
  function equivScene(ctx) {
    var stage = 0, tried = {}, chosen = -1, stratOk = false, done = false;
    var stages = [
      { e: '3(x + 4) − 2(x − 1)', say: 'הביטוי המקורי עם סוגריים.' },
      { e: '3x + 12 − 2x + 2', say: 'מכפילים: ' + m('3 · 4 = 12') + ', ו־' + m('(−2) · (−1) = +2') + '.' },
      { e: '(3x − 2x) + (12 + 2)', say: 'מקבצים איברים דומים: איברי x יחד ומספרים יחד.' },
      { e: 'x + 14', say: 'מכנסים: ' + m('3x − 2x = x') + ' ו־' + m('12 + 2 = 14') + '.' }
    ];
    var forms = ['x + 14', 'x + 10', '5x + 14'];
    var strats = [
      { t: 'הצבה ופתיחת סוגריים בשלבים', ok: true, f: 'נכון: הצבה בודקת שקילות בכמה ערכים, ופתיחה בשלבים מראה למה.' },
      { t: 'בדיקת ערך אחד בלבד', ok: false, f: 'ערך אחד יכול להתאים במקרה. צריך לפחות שני ערכים שונים.' },
      { t: 'השוואת האיבר הראשון בלבד', ok: false, f: 'אי אפשר לשפוט שקילות לפי איבר אחד. כל האיברים משפיעים.' }
    ];
    function orig(x) { return 3 * (x + 4) - 2 * (x - 1); }
    function formVal(i, x) { return i === 0 ? x + 14 : i === 1 ? x + 10 : 5 * x + 14; }
    ctx.draw('<rect x="6" y="6" width="390" height="60" rx="10" fill="' + PAL.soft + '"/>' + mathSvg('exprText', 201, 44, '', PAL.dark, 22));
    var formBtns = '';
    forms.forEach(function (f, i) { formBtns += '<button type="button" class="formBtn" data-i="' + i + '" aria-pressed="false" style="' + BTN + '"><bdi class="math" dir="ltr">' + f + '</bdi></button>'; });
    var box = ctx.extra('<div class="sceneStrip" style="display:block"><b>שלב הפתיחה</b><div id="stageSay" style="margin-top:4px"></div></div>'
      + '<div class="sceneStrip" style="display:block"><b>הצבה</b><div id="subOut" dir="ltr" class="math" style="margin-top:4px">בחר ערך להצבה</div></div>'
      + '<div class="sceneStrip" style="display:block"><b>הצורה המכונסת</b><div role="group" aria-label="בחירת צורה מכונסת" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:6px">' + formBtns + '</div></div>' + stratHtml(strats));
    ctx.register('equivControls', box);
    function triedCount() { return Object.keys(tried).length; }
    function paint(acted) {
      ctx.el('exprText').textContent = stages[stage].e;
      box.querySelector('#stageSay').innerHTML = 'שלב ' + bdi(String(stage + 1)) + ' מתוך ' + bdi('4') + ': ' + stages[stage].say;
      var out = '', k;
      for (k in tried) { if (Object.prototype.hasOwnProperty.call(tried, k)) out += 'x = ' + k + ':  ' + orig(Number(k)) + (chosen >= 0 ? (formVal(chosen, Number(k)) === orig(Number(k)) ? ' = ' : ' ≠ ') + formVal(chosen, Number(k)) : '') + '\u2003'; }
      if (out) box.querySelector('#subOut').textContent = out;
      Array.prototype.forEach.call(box.querySelectorAll('.formBtn'), function (b) {
        var on = Number(b.getAttribute('data-i')) === chosen;
        b.setAttribute('aria-pressed', String(on)); b.style.background = on ? PAL.warmSoft : '#fff';
      });
      if (chosen === 0 && triedCount() >= 2 && stage === 3) {
        ctx.note('הביטויים שקולים: בהצבת ' + m('x = 1') + ' שני הצדדים נותנים ' + m('15') + ', ובכל ערך אחר גם כן.' + (stratOk ? '' : ' בחר עכשיו את האסטרטגיה.'), 'good');
        if (acted && stratOk && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (chosen > 0) {
        var bad = -1;
        for (k in tried) { if (Object.prototype.hasOwnProperty.call(tried, k) && formVal(chosen, Number(k)) !== orig(Number(k))) bad = Number(k); }
        ctx.note(bad >= 0 ? 'ההצבה ' + m('x = ' + bad) + ' מפריכה: ' + m(String(orig(bad))) + ' מול ' + m(String(formVal(chosen, bad))) + '. הצורה הזאת אינה שקולה.' : 'הצבת עד כה לא הפריכה את הצורה הזאת. נסה ערך נוסף כמו ' + m('x = 0') + '.');
      } else {
        ctx.note('צריך להציב לפחות שני ערכים, להגיע לשלב הרביעי ולבחור את הצורה המכונסת. הוצבו ' + m(String(triedCount())) + ' ערכים.');
      }
    }
    [0, 1, 2].forEach(function (v) {
      ctx.button('הצב ' + m('x = ' + v), function () { tried[v] = true; ctx.sfx('tick'); paint(true); ctx.note('x = ' + v + ': ' + orig(v) + (chosen >= 0 ? ' מול ' + formVal(chosen, v) : '')); paint(true); }, { id: 'sub' + v, ghost: true });
    });
    ctx.button('הקודם', function () { stage = Math.max(0, stage - 1); ctx.sfx('tick'); paint(false); }, { id: 'prevStage', ghost: true });
    ctx.button('הבא', function () { stage = Math.min(3, stage + 1); ctx.sfx('tick'); paint(true); }, { id: 'nextStage', ghost: true });
    Array.prototype.forEach.call(box.querySelectorAll('.formBtn'), function (b) {
      b.addEventListener('click', function () { chosen = Number(b.getAttribute('data-i')); ctx.sfx('click'); paint(true); });
    });
    wireStrat(box, strats, function (o) { stratOk = o.ok; paint(true); ctx.note(o.f, o.ok ? 'good' : undefined); });
    paint(false);
  }

  /* ---------- סצנה 4: חיתוך פינה ---------- */
  function cornerScene(ctx) {
    var corner = 1, areaGuess = 0, perGuess = 0, stratOk = false, done = false, U = 24;
    var strats = [
      { t: 'שטח כולל פחות שטח הפינה', ok: true, f: 'נכון: שטח הצורה הוא שטח הריבוע פחות שטח החלק שהוסר.' },
      { t: 'הפחתת צלע הפינה מהשטח', ok: false, f: 'מחסירים שטח משטח. צלע היא אורך, ושטח הפינה הוא צלע כפול צלע.' },
      { t: 'חיבור שני השטחים', ok: false, f: 'החיתוך מסיר חלק מהצורה, ולכן השטח קטן ולא גדול.' }
    ];
    ctx.draw('<path id="shapeFill" fill="' + PAL.soft + '" stroke="' + PAL.dark + '" stroke-width="3" stroke-linejoin="round"/><rect id="cutRect" fill="transparent" stroke="' + PAL.warm + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + mathSvg('', 200, 30, '10', PAL.dark, 18) + mathSvg('', 52, 165, '10', PAL.dark, 18)
      + sliderMarkup('cornerH', 'גודל הפינה שמוסרת; חיצים משנים באחד', 8) + mathSvg('cornerLbl', 200, 315, '', PAL.dark, 16));
    var handle = ctx.el('cornerH');
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:1fr 1fr"><div><b>שטח הצורה</b><span id="areaLive" class="math" dir="ltr"></span></div><div><b>היקף הצורה</b><span id="perLive" class="math" dir="ltr">40</span></div></div>'
      + stepHtml('areaIn', 'שטח', [1, 10]) + stepHtml('perIn', 'היקף', [1, 10]) + stratHtml(strats));
    ctx.register('cornerControls', box);
    function paint(acted) {
      var cs = corner * U, x0 = 80, y0 = 40;
      ctx.el('shapeFill').setAttribute('d', 'M' + (x0 + cs) + ' ' + y0 + ' H' + (x0 + 10 * U) + ' V' + (y0 + 10 * U) + ' H' + x0 + ' V' + (y0 + cs) + ' H' + (x0 + cs) + ' Z');
      var cr = ctx.el('cutRect');
      cr.setAttribute('x', x0); cr.setAttribute('y', y0); cr.setAttribute('width', cs); cr.setAttribute('height', cs);
      handle.setAttribute('transform', 'translate(' + (x0 + cs) + ' ' + (y0 + cs) + ')');
      handle.setAttribute('aria-valuenow', corner);
      handle.setAttribute('aria-valuetext', 'פינה ' + m(corner + ' × ' + corner));
      ctx.el('cornerHValue').textContent = '';
      ctx.el('cornerLbl').textContent = 'פינה ' + corner + ' × ' + corner;
      box.querySelector('#areaLive').textContent = '100 − ' + corner + '² = ' + (100 - corner * corner);
      box.querySelector('#areaIn').textContent = String(areaGuess);
      box.querySelector('#perIn').textContent = String(perGuess);
      if (corner === 4 && areaGuess === 84 && perGuess === 40) {
        ctx.note('נבדק: ' + m('100 − 16 = 84') + '. ההיקף נשאר ' + m('40') + ': הצלעות שהוסרו מוחלפות באורך זהה.' + (stratOk ? '' : ' בחר עכשיו את האסטרטגיה.'), 'good');
        if (acted && stratOk && !done) { done = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (corner !== 4) {
        ctx.note('הפינה כרגע ' + m(corner + ' × ' + corner) + '. הגדל או הקטן אותה עד ' + m('4 × 4') + ', ואז הזן שטח והיקף.');
      } else if (areaGuess === 116 || areaGuess === 96 || areaGuess === 64) {
        ctx.note('השטח שהזנת ' + m(String(areaGuess)) + ' אינו נכון. השטח הוא ' + m('100') + ' פחות שטח הפינה ' + m('4 · 4') + '.');
      } else { ctx.note('הזן שטח והיקף של הצורה. שטח הוא פחות הפינה; היקף ספור לאורך הקצה.'); }
    }
    function setCorner(v) { corner = clamp(Math.round(v), 0, 8); ctx.sfx('tick'); paint(true); }
    wireSliderKeys(handle, function () { return corner; }, setCorner, 8);
    ctx.drag(handle, { move: function (x, y) { setCorner(((x - 80) + (y - 40)) / 2 / U); } });
    wireStep(box, 'areaIn', function () { return areaGuess; }, function (v) { areaGuess = clamp(v, 0, 120); paint(true); });
    wireStep(box, 'perIn', function () { return perGuess; }, function (v) { perGuess = clamp(v, 0, 60); paint(true); });
    wireStrat(box, strats, function (o) { stratOk = o.ok; paint(true); ctx.note(o.f, o.ok ? 'good' : undefined); });
    ctx.button('גדל פינה', function () { setCorner(corner + 1); }, { id: 'growCorner', ghost: true });
    ctx.button('הקטן פינה', function () { setCorner(corner - 1); }, { id: 'shrinkCorner', ghost: true });
    paint(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'בלשי האסטרטגיה', sub: 'לפני שמחשבים שואלים איזו אסטרטגיה מתאימה. כל שלב עובד בגרירה, בכפתורי המסך או במקלדת.',
      tip: 'שלום, אני אליהו. לפני שמחשבים, שואלים איזו אסטרטגיה מתאימה.',
      emoji: '🕵️', eq: m('6 · 11 − 56 = 10'),
      note: 'שש מדידות: ' + m('8, 16, 9, 12, 11, x') + ', וממוצע ' + m('11') + '. הסכום הדרוש ' + m('6 · 11 = 66') + ', הידועים ' + m('8 + 16 + 9 + 12 + 11 = 56') + ', ולכן ' + m('x = 66 − 56 = 10') + '.',
      cue: 'מוכן לפתור כמו בלש?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שחזור נתון חסר', sub: 'ארבעה נתונים ידועים והממוצע ' + m('11') + '. מצא את ' + m('x') + ' בגרירה, בכפתורים או בחיצים, ובחר את האסטרטגיה.',
      tip: 'סכום דרוש פחות ידועים. הממוצע המחושב מתעדכן בזמן אמת.',
      aspect: [WIDTH, 290], alt: 'ציר מספרים מאפס עד שלושים עם ארבעה נתונים ידועים ונתון חסר שניתן להזיז, וסמן ממוצע מחושב',
      cue: 'מצא את הנתון החסר ובחר אסטרטגיה', cueDone: 'מצאת את הנתון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'missControls', text: 'חשב קודם את הסכום הדרוש לחמישה נתונים, ואז חסר את סכום הידועים.' }, setup: missingScene
    },
    {
      mode: 'quiz', tA: 'המספר שנוסף', sub: 'ממוצע חמישה מספרים הוא ' + m('10') + '. מוסיפים מספר שישי והממוצע עולה ל־' + m('11') + '. מהו המספר שנוסף?',
      tip: 'הסכום הישן ' + m('5 · 10') + ', הסכום החדש ' + m('6 · 11') + '. מה ההפרש?', btn: 'המשך ←', win: 'נכון. הסכום גדל מ־' + m('50') + ' ל־' + m('66') + '.', wrongSay: 'איזו אסטרטגיה בחרת, ומה בדק אותה? בדוק מהו הסכום הישן והחדש.',
      opts: [
        { t: m('16'), c: true, f: 'נכון: ' + m('6 · 11 = 66') + ', ' + m('5 · 10 = 50') + '. ההצבה בודקת: ' + m('50 + 16 = 66') + '.' },
        { t: m('11'), f: 'ענית את הממוצע החדש. שאלו על המספר שנוסף, לא על הממוצע.' },
        { t: m('6'), f: 'חישבת ' + m('66 − 60') + ', כאילו הממוצע הישן היה ' + m('10') + ' לשישה מספרים. הסכום הישן הוא ' + m('5 · 10 = 50') + '.' },
        { t: m('66'), f: 'זה הסכום החדש. צריך להפחית ממנו את הסכום הישן ' + m('50') + '.' }
      ], hints: ['עבוד אחורה: מהממוצעים אל הסכומים.', 'הסכום הישן הוא ' + m('5 · 10 = 50') + '. מהו הסכום החדש?', 'הסכום החדש ' + m('66') + '. חשב ' + m('66 − 50') + '.']
    },
    {
      mode: 'scene', tA: 'ספירה מסודרת', sub: 'שתי קוביות הוגנות. סמן כל תא שבו המכפלה זוגית: לחיצה, גרירה בעכבר, כפתורי «סמן תא» ו«נקה», או חיצים עם אנטר ורווח.',
      tip: 'סופרים תאים בצורה מסודרת, שורה אחרי שורה, ולא מנחשים.',
      aspect: [WIDTH, 52], alt: 'לוח שש על שש של מכפלות שתי קוביות, שבו מסמנים תאים עם מכפלה זוגית',
      cue: 'סמן בדיוק את כל התאים עם מכפלה זוגית', cueDone: 'סימנת את כולם. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'diceControls', text: 'מכפלה אי-זוגית רק כששני המספרים אי-זוגיים. התחל משם.' }, setup: diceScene
    },
    {
      mode: 'quiz', tA: 'מכפלה זוגית', sub: 'מטילים שתי קוביות הוגנות. מה ההסתברות שהמכפלה זוגית?',
      tip: 'ספור תאים: כמה מתוך ' + m('36') + ' זוגיים?', btn: 'המשך ←', win: 'נכון. ' + m('27') + ' מתוך ' + m('36') + '.', wrongSay: 'איזו אסטרטגיה בחרת, ומה בדק אותה? ספרו את התאים בצורה מסודרת.',
      opts: [
        { t: 'שלושה רבעים', c: true, f: 'נכון: ' + m('36 − 9 = 27') + ', ולכן ' + m('27') + ' מתוך ' + m('36') + ', שהם שלושה רבעים. ספירה חוזרת: ' + m('18 + 9 = 27') + '.' },
        { t: 'חצי', f: 'הנחת שזוגי ואי-זוגי שווי סיכוי. ספרו תאים: מכפלה אי-זוגית רק ב־' + m('9') + ' מתוך ' + m('36') + '.' },
        { t: 'רבע', f: 'זו ההסתברות למכפלה אי-זוגית, ' + m('9') + ' מתוך ' + m('36') + '. השאלה על זוגית.' },
        { t: 'שני שלישים', f: 'ספרת ' + m('24') + ' תאים במקום ' + m('27') + '. ספירה מסודרת: ' + m('18') + ' תאים בשלוש שורות זוגיות ועוד ' + m('9') + ' בשורות האי-זוגיות.' }
      ], hints: ['ספור לפי הלוח, לא לפי הרגשה.', 'מכפלה אי-זוגית רק כששני המספרים אי-זוגיים: ' + m('3 · 3') + ' תאים.', 'משלים: ' + m('36 − 9') + '. מה ההסתברות?']
    },
    {
      mode: 'scene', tA: 'ביטויים שקולים', sub: 'האם ' + m('3(x + 4) − 2(x − 1)') + ' שקול לצורה מכונסת? הצב ערכים, פתח סוגריים בשלבים עם «הבא» ו«הקודם», ובחר צורה.',
      tip: 'הצבה בשני ערכים לפחות בודקת שקילות. שים לב לסימן המינוס.',
      aspect: [WIDTH, 72], alt: 'הביטוי שלוש סוגריים איקס ועוד ארבע פחות שתיים סוגריים איקס פחות אחד, ושלבי הפתיחה שלו',
      cue: 'הצב שני ערכים, הגע לשלב הרביעי ובחר צורה', cueDone: 'הצורה נבחרה ונבדקה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'equivControls', text: 'הצב ' + m('x = 1') + ' ובדוק: ' + m('15') + ' מול הצורה שבחרת.' }, setup: equivScene
    },
    {
      mode: 'quiz', tA: 'מי שקול?', sub: 'איזה ביטוי שקול ל־' + m('3(x + 4) − 2(x − 1)') + '?',
      tip: 'פתח סוגריים בזהירות ובדוק בהצבה ' + m('x = 1') + '.', btn: 'המשך ←', win: 'נכון. ' + m('3x + 12 − 2x + 2 = x + 14') + '.', wrongSay: 'איזו אסטרטגיה בחרת, ומה בדק אותה? הצב ערך ובדוק.',
      opts: [
        { t: m('x + 14'), c: true, f: 'נכון: ' + m('3x + 12 − 2x + 2 = x + 14') + '. בדיקה ב־' + m('x = 1') + ': ' + m('15') + ' מול ' + m('15') + '.' },
        { t: m('x + 10'), f: m('(−2) · (−1)') + ' הוא ' + m('+2') + ', לא ' + m('−2') + '. לכן קבוע הוא ' + m('14') + '.' },
        { t: m('5x + 14'), f: 'חיברת את ' + m('3x') + ' ו־' + m('2x') + ' במקום להחסיר. הביטוי השני מופיע עם מינוס.' },
        { t: m('x + 12'), f: 'שכחת להכפיל את ' + m('−1') + ' ב־' + m('(−2)') + '. הוא נותן ' + m('+2') + ' ולא נעלם.' }
      ], hints: ['פתח כל סוגריים בנפרד.', m('3(x + 4) = 3x + 12') + '. מה נותן ' + m('−2(x − 1)') + '?', m('3x + 12 − 2x + 2') + '. כנס איברים דומים.']
    },
    {
      mode: 'scene', tA: 'חיתוך פינה', sub: 'מריבוע ' + m('10 × 10') + ' מוציאים פינה. שנה אותה בגרירה, בכפתורי «גדל פינה» ו«הקטן פינה» או בחיצים: הגע ל־' + m('4 × 4') + ' והזן שטח והיקף.',
      tip: 'שטח הצורה הוא שטח הריבוע פחות שטח הפינה. ההיקף כאן נשאר ' + m('40') + '.',
      aspect: [WIDTH, 330], alt: 'ריבוע עשר על עשר שממנו נחתכת פינה ריבועית ניתנת לשינוי, עם ידית בפינה הפנימית',
      cue: 'הגע לפינה ארבע על ארבע והזן שטח והיקף', cueDone: 'הצורה והחישוב מתאימים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cornerControls', text: 'שטח הפינה ' + m('4 · 4 = 16') + '. מה נשאר מהמאה?' }, setup: cornerScene
    },
    {
      mode: 'quiz', tA: 'שטח הצורה', sub: 'מריבוע שצלעו ' + m('10') + ' חותכים ריבוע שצלעו ' + m('4') + ' מהפינה. מה שטח הצורה?',
      tip: 'חיתוך מסיר שטח. מהו שטח הפינה?', btn: 'לסיכום ←', win: 'נכון. ' + m('100 − 16 = 84') + '.', wrongSay: 'איזו אסטרטגיה בחרת, ומה בדק אותה? חשב קודם את שטח הפינה.',
      opts: [
        { t: m('84'), c: true, f: 'נכון: ' + m('100 − 4 · 4 = 84') + '. בדיקה: ' + m('84 + 16 = 100') + '.' },
        { t: m('116'), f: 'חיברת ' + m('100 + 16') + '. החיתוך מסיר שטח.' },
        { t: m('96'), f: 'חישבת ' + m('100 − 4') + ': הפחתת צלע במקום שטח ' + m('4 · 4 = 16') + '.' },
        { t: m('64'), f: 'ריבעת את ' + m('8') + ', כלומר חישבת ריבוע אחר ולא הפחתת את שטח הפינה.' }
      ], hints: ['שטח ריבוע הוא צלע כפול צלע.', 'שטח הפינה ' + m('4 · 4 = 16') + '.', m('100 − 16') + '. כמה נשאר?']
    },
    {
      mode: 'finish', tA: 'סיימת: בלש אסטרטגיה', sub: 'עבודה אחורה, ספירה מסודרת, הצבה וחיסור שטחים: כל בעיה צריכה בחירה ובדיקה.',
      tip: 'כל הכבוד. לפני שמחשבים, שואלים איזו אסטרטגיה מתאימה.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'נתון חסר: סכום דרוש פחות ידועים. ספירה: במשלים. שקילות: הצבה. צורות: שטח פחות שטח.',
      formula: 'בוחרים אסטרטגיה, מנסים, בודקים ומנמקים.'
    }
  ];

  window.NoamGame.boot({
    slug: 'non-routine-problems-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'שחזור נתון חסר', math: '66 − 50 = 16' },
      { step: 4, name: 'ספירה מסודרת', math: '36 − 9 = 27' },
      { step: 6, name: 'ביטויים שקולים', math: '3x + 12 − 2x + 2 = x + 14' },
      { step: 8, name: 'חיתוך צורות', math: '100 − 16 = 84' }
    ],
    bonus: {
      label: 'מכונת הבעיות', closeLabel: 'סגור את המכונה', hint: 'בחר אסטרטגיה ופתור בעיה חדשה.',
      setup: function (box, ctx) {
        var kind = 0, answer = 0, guess = 0, data = {}, stratIdx = -1, strats = [];
        box.innerHTML = '<div class="bTitle">מכונת הבעיות</div><div class="bSub" data-q></div>'
          + '<div class="bChip" data-d dir="ltr" style="font-size:18px;max-width:100%;white-space:normal"></div>'
          + '<div data-s></div>' + stepHtml('bGuess', 'התשובה', [1, 10])
          + '<div class="bOk" data-n hidden role="status"></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">בעיה חדשה ↻</button>';
        var note = box.querySelector('[data-n]');
        function paintGuess() { box.querySelector('#bGuess').textContent = String(guess); note.hidden = true; }
        function roll() {
          kind = randomInt(0, 3); guess = 0; stratIdx = -1;
          var q = '', d = '', sOpts, i, known, sum, n, M;
          if (kind === 0) {
            do {
              n = randomInt(4, 6); M = randomInt(8, 14); known = []; sum = 0;
              for (i = 0; i < n - 1; i++) { known.push(M + randomInt(-3, 3)); sum += known[i]; }
              answer = n * M - sum;
            } while (answer < 1 || answer > 40);
            data = { n: n, M: M, sum: sum };
            q = 'הממוצע של ' + bdi(String(n)) + ' מספרים הוא ' + bdi(String(M)) + '. מה המספר החסר?';
            d = known.join(', ') + ', x';
            sOpts = ['סכום דרוש פחות ידועים', 'ניחוש קרוב לממוצע', 'ממוצע הידועים'];
          } else if (kind === 1) {
            var even = randomInt(0, 1) === 0;
            answer = even ? 27 : 9; data = { even: even };
            q = 'שתי קוביות: בכמה תאים מתוך ' + bdi('36') + ' המכפלה ' + (even ? 'זוגית' : 'אי-זוגית') + '?';
            d = '6 × 6';
            sOpts = ['ספירה מסודרת במשלים', 'ניחוש חצי חצי', 'ספירת שורה אחת'];
          } else if (kind === 2) {
            var a = randomInt(2, 5), c = randomInt(1, a - 1), b = randomInt(1, 6), dd = randomInt(1, 5);
            answer = a * b + c * dd; data = { a: a, b: b, c: c, d: dd };
            q = 'מה המספר הקבוע אחרי כינוס?';
            d = a + '(x + ' + b + ') − ' + c + '(x − ' + dd + ')';
            sOpts = ['פתיחת סוגריים וכינוס', 'הצבת ערך אחד בלבד', 'מחיקת הסוגריים'];
          } else {
            var s = randomInt(8, 12), k = randomInt(2, 5);
            answer = s * s - k * k; data = { s: s, k: k };
            q = 'מריבוע שצלעו ' + bdi(String(s)) + ' חותכים ריבוע שצלעו ' + bdi(String(k)) + ' מהפינה. מה השטח?';
            d = s + ' × ' + s + ' − ' + k + ' × ' + k;
            sOpts = ['שטח כולל פחות שטח הפינה', 'חיבור שטחים', 'הפחתת צלעות'];
          }
          strats = sOpts.map(function (t, idx) { return { t: t, ok: idx === 0 }; });
          box.querySelector('[data-q]').innerHTML = q;
          box.querySelector('[data-d]').textContent = d;
          box.querySelector('[data-s]').innerHTML = stratHtml(strats);
          wireStrat(box.querySelector('[data-s]'), strats, function (o) { stratIdx = o.ok ? 0 : 1; note.hidden = true; });
          paintGuess();
        }
        function wrongText() {
          if (kind === 0) {
            if (guess === data.n * data.M) return 'זה הסכום הדרוש ' + bdi(String(data.n * data.M)) + '. חסר ממנו את סכום הידועים ' + bdi(String(data.sum)) + '.';
            if (guess === data.M) return 'זה הממוצע, לא הנתון החסר. הסכום הדרוש הוא ' + bdi(data.n + ' · ' + data.M + ' = ' + data.n * data.M) + '.';
            return 'בדיקה: ' + bdi(data.sum + ' + ' + guess + ' = ' + (data.sum + guess)) + ', והסכום הדרוש ' + bdi(String(data.n * data.M)) + '.';
          }
          if (kind === 1) {
            if (guess === 36 - answer) return 'ספרת את המשלים. הוא ' + bdi(String(36 - answer)) + ', והשאלה על הצד השני.';
            if (guess === 18) return 'חצית ב־' + bdi('2') + ' בלי לספור. ספירה מסודרת נותנת ' + bdi(String(answer)) + '.';
            return 'ספור שוב שורה אחרי שורה: אי-זוגית רק ב־' + bdi('3 · 3 = 9') + ' תאים.';
          }
          if (kind === 2) {
            if (guess === data.a * data.b - data.c * data.d) return 'שגיאת סימן: ' + bdi('(−' + data.c + ') · (−' + data.d + ') = +' + data.c * data.d) + ', ולא מינוס.';
            if (guess === data.a * data.b) return 'שכחת את האיבר מהסוגריים השני: ' + bdi('+' + data.c * data.d) + '.';
            return 'בדיקה בהצבה ' + bdi('x = 0') + ': הביטוי נותן ' + bdi(String(answer)) + '.';
          }
          if (guess === data.s * data.s + data.k * data.k) return 'חיברת שטחים. החיתוך מסיר את שטח הפינה ' + bdi(data.k + ' · ' + data.k + ' = ' + data.k * data.k) + '.';
          if (guess === data.s * data.s - data.k) return 'הפחתת צלע ' + bdi(String(data.k)) + ' במקום שטח ' + bdi(String(data.k * data.k)) + '.';
          return 'בדיקה: ' + bdi(guess + ' + ' + data.k * data.k + ' = ' + (guess + data.k * data.k)) + ' במקום ' + bdi(String(data.s * data.s)) + '.';
        }
        wireStep(box, 'bGuess', function () { return guess; }, function (v) { guess = clamp(v, 0, 200); paintGuess(); });
        box.querySelector('[data-check]').addEventListener('click', function () {
          note.hidden = false;
          if (stratIdx < 0) { note.style.color = '#b45309'; note.textContent = 'קודם בחר אסטרטגיה, ואז בדוק.'; return; }
          if (guess !== answer) { note.style.color = '#b91c1c'; note.innerHTML = wrongText(); ctx.sfx('error'); return; }
          note.style.color = PAL.good;
          note.innerHTML = 'נכון! התשובה ' + bdi(String(answer)) + (stratIdx === 0 ? ', והאסטרטגיה מתאימה.' : '. אבל האסטרטגיה שבחרת לא מתאימה, כדאי לנמק בשיטה הראשונה.');
          ctx.sfx('correct');
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
