/** סדנת היחסים: מצמצמים, מחלקים לפי יחס, שומרים מנה, ובונים מלבן לפי יחס והיקף. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var RED = '#b91c1c', BLUE = '#1d4ed8';
  var HOW = 'גרור את הידית, לחץ על הכפתורים, או השתמש במקלדת: Tab, חיצים, Home ו־End, ו־Enter או רווח לבדיקה.';

  function bounded(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
  function svgMath(x, y, value, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 18) + '" fill="' + (color || PAL.ink) + '">' + value + '</text>';
  }
  function svgHebrew(x, y, value, size) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="' + (size || 16) + '" fill="' + PAL.ink + '">' + value + '</text>';
  }
  function readout(label, key, color) {
    return '<div><b>' + label + '</b><span dir="ltr" class="math" data-v="' + key + '" style="color:' + (color || PAL.ink) + '"></span></div>';
  }
  function ltr(value) { return '<bdi dir="ltr" class="math">' + value + '</bdi>'; }
  /* ידית SVG נגישה: חיצים, Home, End, ו־Enter או רווח לבדיקה. */
  function keyMove(el, step, change, check) {
    el.addEventListener('keydown', function (event) {
      var k = event.key, d = 0;
      if (k === 'ArrowRight' || k === 'ArrowUp') d = step;
      else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -step;
      else if (k === 'Home') d = -1e9;
      else if (k === 'End') d = 1e9;
      else if (k === 'Enter' || k === ' ') { event.preventDefault(); check(); return; }
      else return;
      event.preventDefault();
      change(d);
    });
  }
  function handleHtml(id, label, min, max, now) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min + '" aria-valuemax="' + max + '" aria-valuenow="' + now + '" style="cursor:grab;touch-action:none">'
      + '<circle class="hit" r="26" fill="transparent" stroke="none"/><circle r="9" fill="' + PAL.warmSoft + '" stroke="' + PAL.dark + '" stroke-width="3"/></g>'
      + '<style>#' + id + ':focus-visible .hit{stroke:' + PAL.ink + ';stroke-width:3}</style>';
  }

  /* סצנה 1: מצמצמים את שני הרכיבים באותו מחלק. */
  function reduceScene(ctx) {
    var DIV = [1, 3], idx = 0, complete = false;
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,minmax(0,1fr))">'
      + readout('מחלק', 'd') + readout('היחס', 'ratio')
      + readout('אדומים', 'r', RED) + readout('כחולים', 'b', BLUE) + '</div>');
    box.style.width = '100%';
    ctx.draw(svgHebrew(201, 22, 'כל סמל שווה למחלק אסימונים', 14)
      + '<g id="tok"></g><line x1="70" y1="215" x2="330" y2="215" stroke="' + PAL.line + '" stroke-width="4" stroke-linecap="round"/>'
      + svgMath(70, 262, '1', 16) + svgMath(330, 262, '3', 16)
      + '<g id="rdiv-wrap">' + handleHtml('rdiv', 'בורר המחלק המשותף: אחד או שלוש', 1, 3, 1) + '</g>');
    var handle = ctx.el('rdiv'), tok = ctx.el('tok');
    ctx.register('divisor', handle);
    function render() {
      var d = DIV[idx], r = 6 / d, b = 9 / d, s = '';
      var i;
      s += svgHebrew(201, 52, 'אדום: עיגול', 14);
      for (i = 0; i < r; i++) s += '<circle cx="' + (201 + (i - (r - 1) / 2) * 40) + '" cy="82" r="14" fill="' + RED + '"/>';
      s += svgHebrew(201, 124, 'כחול: ריבוע', 14);
      for (i = 0; i < b; i++) s += '<rect x="' + (201 + (i - (b - 1) / 2) * 36 - 13) + '" y="136" width="26" height="26" rx="4" fill="' + BLUE + '"/>';
      tok.innerHTML = s;
      handle.setAttribute('transform', 'translate(' + (idx ? 330 : 70) + ' 215)');
      handle.setAttribute('aria-valuenow', String(d));
      handle.setAttribute('aria-valuetext', 'מחלק ' + d);
      box.querySelector('[data-v="d"]').textContent = String(d);
      box.querySelector('[data-v="ratio"]').textContent = r + ' : ' + b;
      box.querySelector('[data-v="r"]').textContent = '6 ÷ ' + d + ' = ' + r;
      box.querySelector('[data-v="b"]').textContent = '9 ÷ ' + d + ' = ' + b;
      ctx.caption(m('6 ÷ ' + d + ' = ' + r) + ' ו־' + m('9 ÷ ' + d + ' = ' + b));
    }
    function setIdx(i) {
      i = bounded(i, 0, 1);
      if (complete || i === idx) return;
      idx = i;
      ctx.sfx('tick');
      render();
      ctx.note('מחלק ' + m(String(DIV[idx])) + ' חילק את שני הרכיבים יחד. לחץ בדוק.');
    }
    function check() {
      if (complete) return;
      if (DIV[idx] === 3) {
        complete = true;
        ctx.note('נכון: ' + m('6 ÷ 3 = 2') + ' ו־' + m('9 ÷ 3 = 3') + '. ל־' + m('2') + ' ול־' + m('3') + ' אין גורם משותף גדול מ־' + m('1') + ', ולכן היחס ' + m('2 : 3') + ' מצומצם.', 'good');
        ctx.sfx('correct');
        ctx.burst(14);
        ctx.solved();
      } else {
        ctx.note('מחלק ' + m('1') + ' שומר על היחס ' + m('6 : 9') + ' אבל אינו מצמצם אותו עד הסוף. חפש מספר גדול יותר שמחלק את ' + m('6') + ' ואת ' + m('9') + '.');
        ctx.sfx('error');
      }
    }
    var prev = ctx.button('המחלק הקודם', function () { setIdx(idx - 1); }, { id: 'reduce-prev', ghost: true });
    var next = ctx.button('המחלק הבא', function () { setIdx(idx + 1); }, { id: 'reduce-next', target: 'divisor' });
    ctx.button('בדוק', check, { id: 'reduce-check' });
    prev.style.minWidth = next.style.minWidth = '44px';
    keyMove(handle, 1, function (d) { setIdx(idx + (d > 0 ? 1 : -1)); }, check);
    ctx.drag(handle, { start: function (x) { setIdx(x < 200 ? 0 : 1); }, move: function (x) { setIdx(x < 200 ? 0 : 1); } });
    render();
    ctx.note('מחלקים את האדומים ואת הכחולים באותו מספר. ' + HOW);
  }

  /* סצנה 2: חבילות של יחס. */
  function bundleScene(ctx) {
    var bundles = 1, complete = false;
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(4,minmax(0,1fr))">'
      + readout('חבילות', 'bundles') + readout('אדומים', 'red', RED)
      + readout('כחולים', 'blue', BLUE) + readout('סך הכול', 'total') + '</div>');
    box.style.width = '100%';
    function renderBundles() {
      var drawing = svgHebrew(113, 25, 'אדום: עיגול', 15) + svgHebrew(287, 25, 'כחול: ריבוע', 15);
      for (var j = 0; j < bundles; j++) {
        var left = j % 2 === 0 ? 22 : 210;
        var top = 44 + Math.floor(j / 2) * 52;
        drawing += '<rect x="' + left + '" y="' + top + '" width="170" height="42" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>';
        for (var token = 0; token < 5; token++) {
          var center = left + 25 + token * 30;
          drawing += token < 2
            ? '<circle cx="' + center + '" cy="' + (top + 21) + '" r="9" fill="' + RED + '"/>'
            : '<rect x="' + (center - 9) + '" y="' + (top + 12) + '" width="18" height="18" rx="3" fill="' + BLUE + '"/>';
        }
      }
      ctx.draw(drawing);
      box.querySelector('[data-v="bundles"]').textContent = String(bundles);
      box.querySelector('[data-v="red"]').textContent = String(2 * bundles);
      box.querySelector('[data-v="blue"]').textContent = String(3 * bundles);
      box.querySelector('[data-v="total"]').textContent = String(5 * bundles);
      ctx.caption(m('2 + 3 = 5') + ' אסימונים בחבילה');
    }
    function change(delta) {
      if (complete) return;
      bundles = bounded(bundles + delta, 0, 8);
      ctx.sfx('click');
      renderBundles();
      ctx.note('כרגע יש ' + m(String(5 * bundles)) + ' אסימונים. הוסף או הסר חבילות שלמות עד ' + m('40') + ' ולחץ בדוק. ' + HOW.replace('גרור את הידית, ', ''));
    }
    var plusBundle = ctx.button('+ חבילה', function () { change(1); }, { id: 'ratio-add', target: 'bundles' });
    var minusBundle = ctx.button('− חבילה', function () { change(-1); }, { id: 'ratio-minus', ghost: true });
    var checkBundles = ctx.button('בדוק', function () {
      if (complete) return;
      if (bundles === 8) {
        complete = true;
        plusBundle.disabled = minusBundle.disabled = checkBundles.disabled = equalParts.disabled = true;
        ctx.note('נכון: ' + m('40 ÷ (2 + 3) = 8') + ' חבילות. ' + m('8 × 2 = 16') + ' אדומים, ' + m('8 × 3 = 24') + ' כחולים, ו־' + m('16 + 24 = 40') + '. היחס ' + m('16 : 24') + ' הוא עדיין ' + m('2 : 3') + '.', 'good');
        ctx.sfx('correct');
        ctx.burst(14);
        ctx.solved();
      } else {
        ctx.note('יש ' + m(String(5 * bundles)) + ' אסימונים ולא ' + m('40') + '. כל חבילה היא ' + m('2 + 3 = 5') + ' אסימונים; כמה חבילות צריך?');
        ctx.sfx('error');
      }
    }, { id: 'ratio-check' });
    var equalParts = ctx.button('חלק שווה בשווה?', function () {
      if (complete) return;
      ctx.note('חלוקה שווה של ' + m('40') + ' תיתן ' + m('20') + ' מכל צבע: יחס ' + m('1 : 1') + ', לא ' + m('2 : 3') + '. שכפל את שתי הכמויות יחד, לא חצי־חצי.');
      ctx.sfx('error');
    }, { id: 'ratio-equal', ghost: true });
    renderBundles();
    ctx.note('כל חבילה: שני אדומים ושלושה כחולים. ' + HOW.replace('גרור את הידית, ', ''));
  }

  /* סצנה 3: פרופורציה ישרה, עם סמן מחיר נגרר. */
  function directScene(ctx) {
    var price = 12, complete = false, OY = 216;
    var table = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,minmax(0,1fr))">'
      + readout('מחברות במחיר ידוע', 'known-count') + readout('מחיר ידוע בשקלים', 'known-price')
      + readout('מחברות במשימה', 'target-count') + readout('המחיר שהצעת', 'guess') + '</div>');
    table.style.width = '100%';
    table.querySelector('[data-v="known-count"]').textContent = '3';
    table.querySelector('[data-v="known-price"]').textContent = '12';
    table.querySelector('[data-v="target-count"]').textContent = '7';
    var drawing = svgHebrew(110, 23, 'מחיר בשקלים', 15) + svgHebrew(320, 253, 'מחברות', 15);
    [0, 12, 28, 40].forEach(function (amount) {
      var height = OY - amount * 5;
      drawing += '<line x1="58" y1="' + height + '" x2="346" y2="' + height + '" stroke="' + PAL.line + '" stroke-width="1"/>' + svgMath(34, height + 5, String(amount), 14);
    });
    drawing += '<path d="M58 16 V216 H346" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>';
    [0, 1, 3, 7, 8].forEach(function (count) { drawing += svgMath(58 + count * 36, 236, String(count), 14); });
    drawing += '<line x1="58" y1="216" x2="346" y2="56" stroke="' + PAL.main + '" stroke-width="3"/>';
    [0, 1, 3].forEach(function (count) {
      drawing += '<circle cx="' + (58 + count * 36) + '" cy="' + (OY - count * 20) + '" r="5" fill="' + PAL.main + '" stroke="#fff" stroke-width="2"/>';
    });
    drawing += svgMath(214, 146, '(3, 12)', 16, PAL.dark)
      + '<line id="pline" x1="310" y1="216" x2="310" y2="156" stroke="' + PAL.warm + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + handleHtml('pdot', 'הצעת מחיר לשבע מחברות, בשקלים. חיצים משנים בארבעה', 0, 40, 12);
    ctx.draw(drawing);
    var dot = ctx.el('pdot'), line = ctx.el('pline');
    ctx.register('price', dot);
    function renderDirect() {
      var y = OY - price * 5;
      dot.setAttribute('transform', 'translate(310 ' + y + ')');
      dot.setAttribute('aria-valuenow', String(price));
      dot.setAttribute('aria-valuetext', price + ' שקלים');
      dot.querySelector('circle:not(.hit)').setAttribute('fill', complete ? PAL.good : PAL.warmSoft);
      line.setAttribute('y2', String(y));
      table.querySelector('[data-v="guess"]').textContent = String(price);
      ctx.caption('מחיר ליחידה: ' + m('12 ÷ 3 = 4') + ' שקלים');
    }
    function setPrice(p) {
      p = bounded(Math.round(p / 4) * 4, 0, 40);
      if (complete || p === price) return;
      price = p;
      ctx.sfx('tick');
      renderDirect();
      ctx.note('העיגול מציג את הצעתך עבור שבע מחברות: ' + m(String(price)) + ' ₪. בחר מחיר ולחץ בדוק.');
    }
    function check() {
      if (complete) return;
      if (price === 28) {
        complete = true;
        renderDirect();
        ctx.note('נכון: ' + m('7 × 4 = 28') + ' שקלים. המנה נשמרת: ' + m('28 ÷ 7 = 4') + '.', 'good');
        addPrice.disabled = lowerPrice.disabled = checkPrice.disabled = true;
        ctx.sfx('correct');
        ctx.burst(14);
        ctx.solved();
      } else {
        if (price === 16) ctx.note('הוספת רק ' + m('4') + ' למחיר ' + m('12') + '. נוספו ארבע מחברות, וכל אחת עולה ' + m('4') + ' שקלים; צריך להוסיף את המחיר של כולן.');
        else if (price === 12) ctx.note(m('12') + ' ₪ הוא מחיר של שלוש מחברות. במשימה יש שבע; מצא קודם מחיר של מחברת אחת.');
        else ctx.note('בדוק מחיר ליחידה: מחברת אחת עולה ' + m('4') + ' שקלים. כפל במחברות שבמשימה, לא במחיר של שלוש מחברות.');
        ctx.sfx('error');
      }
    }
    var addPrice = ctx.button(m('+4') + ' ₪', function () { setPrice(price + 4); }, { id: 'direct-add', target: 'price' });
    var lowerPrice = ctx.button(m('−4') + ' ₪', function () { setPrice(price - 4); }, { id: 'direct-minus', ghost: true });
    var checkPrice = ctx.button('בדוק', check, { id: 'direct-check' });
    addPrice.setAttribute('aria-label', 'הוסף ארבעה שקלים להצעה');
    lowerPrice.setAttribute('aria-label', 'הפחת ארבעה שקלים מההצעה');
    keyMove(dot, 4, function (d) { setPrice(price + d); }, check);
    ctx.drag(dot, { start: function (x, y) { setPrice((OY - y) / 5); }, move: function (x, y) { setPrice((OY - y) / 5); } });
    renderDirect();
    ctx.note('אין הנחת כמות או תשלום נוסף. הנקודות המלאות הן מחירים ידועים; העיגול הוא ההצעה שלך, לא נתון. ' + HOW);
  }

  /* סצנה 4: מלבן ביחס 5 : 3 והיקף 48. */
  function rectScene(ctx) {
    var u = 1, complete = false, X0 = 60, GAP = 56, S = 9;
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(2,minmax(0,1fr))">'
      + readout('ערך חלק', 'u') + readout('היקף', 'p')
      + readout('אורך', 'l') + readout('רוחב', 'w') + '</div>');
    box.style.width = '100%';
    var base = svgHebrew(201, 14, 'סרט ההיקף: שני אורכים ושני רוחבים', 13)
      + '<g id="rect"></g><line x1="60" y1="238" x2="340" y2="238" stroke="' + PAL.line + '" stroke-width="4" stroke-linecap="round"/>';
    for (var t = 1; t <= 6; t++) base += svgMath(X0 + (t - 1) * GAP, 280, String(t), 14);
    ctx.draw(base + handleHtml('udot', 'ערך חלק בסנטימטרים, מאחד עד שש', 1, 6, 1));
    var handle = ctx.el('udot'), rectG = ctx.el('rect');
    ctx.register('part', handle);
    function render() {
      var L = 5 * u, W = 3 * u, w = L * S, h = W * S;
      rectG.innerHTML = '<rect x="40" y="30" width="' + w + '" height="' + h + '" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="4" stroke-dasharray="10 5"/>'
        + svgMath(40 + w / 2, 24, 'L = ' + L, 14, PAL.dark) + svgMath(40 + w + 32, 30 + h / 2 + 5, 'W = ' + W, 14, PAL.dark);
      handle.setAttribute('transform', 'translate(' + (X0 + (u - 1) * GAP) + ' 238)');
      handle.setAttribute('aria-valuenow', String(u));
      handle.setAttribute('aria-valuetext', 'ערך חלק ' + u + ', אורך ' + L + ', רוחב ' + W + ', היקף ' + 2 * (L + W));
      box.querySelector('[data-v="u"]').textContent = u + ' ס״מ';
      box.querySelector('[data-v="p"]').textContent = 2 * (L + W) + ' ס״מ';
      box.querySelector('[data-v="l"]').textContent = '5 × ' + u + ' = ' + L;
      box.querySelector('[data-v="w"]').textContent = '3 × ' + u + ' = ' + W;
      ctx.caption(m('P = 2(5 × ' + u + ' + 3 × ' + u + ') = ' + 2 * (L + W)));
    }
    function setU(n) {
      n = bounded(n, 1, 6);
      if (complete || n === u) return;
      u = n;
      ctx.sfx('tick');
      render();
      ctx.note('שני הממדים משתנים יחד, והיחס ' + m('5 : 3') + ' נשמר. ההיקף כעת ' + m(String(16 * u)) + ' ס״מ ונדרש ' + m('48') + '. לחץ בדוק.');
    }
    function check() {
      if (complete) return;
      if (u === 3) {
        complete = true;
        ctx.note('נכון: חצי היקף ' + m('48 ÷ 2 = 24') + ', שמונה חלקים, חלק ' + m('24 ÷ 8 = 3') + '. אורך ' + m('15') + ' ורוחב ' + m('9') + '. בדיקות: ' + m('15 : 9 = 5 : 3') + ' ו־' + m('2 × (15 + 9) = 48') + '.', 'good');
        pl.disabled = mi.disabled = ck.disabled = true;
        ctx.sfx('correct');
        ctx.burst(14);
        ctx.solved();
      } else {
        ctx.note('ההיקף ' + m(String(16 * u)) + ' ס״מ, ולא ' + m('48') + (u < 3 ? '. המלבן קטן מדי.' : '. המלבן גדול מדי.') + ' שים לב: ההיקף כולל שני אורכים ושני רוחבים.');
        ctx.sfx('error');
      }
    }
    var mi = ctx.button('הקטן ערך חלק', function () { setU(u - 1); }, { id: 'rect-minus', ghost: true });
    var pl = ctx.button('הגדל ערך חלק', function () { setU(u + 1); }, { id: 'rect-add', target: 'part' });
    var ck = ctx.button('בדוק', check, { id: 'rect-check' });
    keyMove(handle, 1, function (d) { setU(d > 100 ? 6 : d < -100 ? 1 : u + d); }, check);
    function at(x) { setU(Math.round((x - X0) / GAP) + 1); }
    ctx.drag(handle, { start: at, move: at });
    render();
    ctx.note('יחס אורך לרוחב ' + m('5 : 3') + ', היקף ' + m('48') + ' ס״מ. ' + HOW);
  }

  /* העשרה: פרופורציה הפוכה (אינה תנאי להשלמת הנושא). */
  function inverseScene(ctx) {
    var workers = 4, complete = false;
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(3,minmax(0,1fr))">'
      + readout('עובדים', 'workers') + readout('שעות', 'hours') + readout('שעות־עובד', 'work') + '</div>'
      + '<div class="stepper" style="margin-top:10px"><div class="unit">'
      + '<button type="button" id="inverse-minus" aria-label="עובד אחד פחות">−</button>'
      + '<b style="font-size:13px">עובדים</b><span class="var math" dir="ltr" data-worker-value></span>'
      + '<button type="button" id="inverse-add" aria-label="עובד אחד נוסף">+</button></div></div>'
      + '<p style="font-size:13px;line-height:1.5;text-align:center;margin:10px 0 0">כולם עובדים באותו קצב, איש אינו מפריע לאחר, ואפשר לחלק את העבודה ביניהם.</p>');
    var moreWorkers = box.querySelector('#inverse-add');
    var fewerWorkers = box.querySelector('#inverse-minus');
    function renderInverse() {
      var hours = 24 / workers;
      var hoursText = workers === 7 ? '≈ 3.43' : String(hours);
      var rectWidth = workers * 32, rectHeight = hours * 8;
      var top = 252 - rectHeight;
      var drawing = svgHebrew(201, 24, 'אותה עבודה, צורה משתנה', 17)
        + svgHebrew(33, 46, 'שעות', 14) + svgHebrew(335, 278, 'עובדים', 14);
      drawing += '<path d="M70 56 V252 H336 M66 62 L70 56 L74 62 M330 248 L336 252 L330 256" fill="none" stroke="' + PAL.ink + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      drawing += '<rect x="70" y="' + top + '" width="' + rectWidth + '" height="' + rectHeight + '" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>';
      for (var column = 1; column < workers; column++) {
        drawing += '<line x1="' + (70 + column * 32) + '" y1="' + top + '" x2="' + (70 + column * 32) + '" y2="252" stroke="' + PAL.line + '"/>';
      }
      for (var hourLine = 1; hourLine < hours; hourLine++) {
        drawing += '<line x1="70" y1="' + (252 - hourLine * 8) + '" x2="' + (70 + rectWidth) + '" y2="' + (252 - hourLine * 8) + '" stroke="' + PAL.line + '"/>';
      }
      drawing += svgMath(70 + rectWidth / 2, 277, String(workers), 18, PAL.dark);
      drawing += svgMath(35, top + rectHeight / 2 + 5, hoursText, workers === 7 ? 13 : 17, PAL.dark);
      drawing += '<rect x="' + (70 + rectWidth / 2 - 14) + '" y="' + (top + rectHeight / 2 - 11) + '" width="28" height="22" rx="5" fill="#fff"/>';
      drawing += svgMath(70 + rectWidth / 2, top + rectHeight / 2 + 6, '24', 17);
      ctx.draw(drawing);
      box.querySelector('[data-v="workers"]').textContent = String(workers);
      box.querySelector('[data-v="hours"]').textContent = hoursText;
      box.querySelector('[data-v="work"]').textContent = '24';
      box.querySelector('[data-worker-value]').textContent = String(workers);
      fewerWorkers.disabled = complete || workers === 1;
      moreWorkers.disabled = complete || workers === 8;
      ctx.caption(workers === 7 ? m('7 × (24 ÷ 7) = 24') : m(workers + ' × ' + hoursText + ' = 24'));
    }
    function changeWorkers(delta) {
      if (complete) return;
      workers = bounded(workers + delta, 1, 8);
      ctx.sfx('tick');
      renderInverse();
      ctx.note('יותר עובדים — פחות שעות. מצא את מספר העובדים שייתן שלוש שעות, ואז בדוק.');
    }
    moreWorkers.addEventListener('click', function () { changeWorkers(1); });
    fewerWorkers.addEventListener('click', function () { changeWorkers(-1); });
    ctx.register('workers', box);
    var checkWorkers = ctx.button('בדוק', function () {
      if (complete) return;
      if (workers === 8) {
        complete = true;
        renderInverse();
        checkWorkers.disabled = true;
        doubleTime.disabled = true;
        ctx.note('נכון: ' + m('8 × 3 = 24') + '. הכפלת את מספר העובדים, ולכן הזמן נחצה משש לשלוש שעות.', 'good');
        ctx.sfx('correct');
        ctx.burst(14);
        ctx.solved();
      } else {
        if (workers === 2) ctx.note('הקטנת את מספר העובדים, ולכן הזמן התארך ל־' + m('12') + ' שעות. כדי לקצר לשלוש שעות צריך יותר עובדים, לא פחות.');
        else ctx.note('המכפלה צריכה להישאר ' + m('24') + '. חפש מספר עובדים שעבורו ' + m('24 ÷ x = 3') + '.');
        ctx.sfx('error');
      }
    }, { id: 'inverse-check' });
    var doubleTime = ctx.button('גם השעות מוכפלות?', function () {
      if (complete) return;
      ctx.note('לא. שמונה עובדים במשך שתים עשרה שעות יתנו ' + m('8 × 12 = 96') + ' שעות־עובד, אבל העבודה היא ' + m('24') + '. זו חשיבה על פרופורציה ישרה; כאן הכפלת העובדים חוצה את הזמן.');
      ctx.sfx('error');
    }, { id: 'inverse-double', ghost: true });
    renderInverse();
    ctx.note('העשרה, לא חובה: ' + m('4 × 6 = 24') + ' שעות־עובד. השטח מייצג כמות עבודה. הכפתורים והמקלדת (Tab ו־Enter) מפעילים את אותן פעולות.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'סדנת היחסים',
      sub: 'אותה השוואה בכמויות שונות: מצמצמים, מחלקים סך ושומרים מנה.',
      tip: 'שלום, אני אליהו. שישה אדומים ותשעה כחולים הם אותו יחס כמו שניים ושלושה. נבדוק מה נשמר.',
      emoji: '🧮', eq: m('6 : 9 = 2 : 3'),
      note: 'היחס ' + m('2 : 3') + ' לבדו אינו אומר שיש בדיוק חמישה אסימונים. בכל משימה אפשר לגרור, ללחוץ על הכפתורים, או להשתמש במקלדת: Tab, חיצים ו־Enter.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מצמצמים יחד',
      sub: 'צמצם את ' + m('6 : 9') + ' — חלק את שני הרכיבים באותו מחלק.',
      tip: 'בחר מחלק משותף אחד לאדומים ולכחולים. אסור לחלק רכיב אחד בלבד.',
      aspect: [402, 285], alt: 'שש עיגולים אדומים ותשעה ריבועים כחולים. ידית בוחרת מחלק אחד או שלוש, והסמלים מתקבצים בהתאם. טבלת ערכים מציגה את התוצאה',
      cue: 'בחר מחלק ובדוק. ' + HOW, cueDone: 'היחס מצומצם. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'divisor', text: 'לחץ על המחלק הבא, או גרור את הידית אל שלוש.' }, setup: reduceScene
    },
    {
      mode: 'quiz', tA: 'מהו היחס המצומצם?',
      sub: 'מהו היחס המצומצם של ' + m('6 : 9') + ', אדומים לכחולים?',
      tip: 'חפש גורם משותף ל־6 ול־9, וחלק בו את שני הרכיבים.', btn: 'המשך ←',
      opts: [
        { t: '2 : 3', c: true, f: 'נכון: מחלקים את שני הרכיבים ב־' + m('3') + ', והסדר נשמר: ' + m('6 ÷ 3 = 2') + ' ו־' + m('9 ÷ 3 = 3') + '.' },
        { t: '3 : 2', f: 'החלפת בין אדומים לכחולים. הרכיב הראשון נשאר של האדומים.' },
        { t: '2 : 9', f: 'חילקת רק את האדומים. כדי לשמור יחס מחלקים את שני הרכיבים באותו מספר.' },
        { t: '3 : 6', f: 'חיסרת ' + m('3') + ' מכל רכיב. יחס נשמר בכפל או בחילוק משותף, לא בחיסור משותף.' }
      ],
      win: 'בדיוק. חילקנו את שני הרכיבים באותו גורם.', wrongSay: 'שני הרכיבים צריכים לעבור אותה פעולה, ובאותו סדר.',
      hints: ['חפש גורם משותף ל־' + m('6') + ' ול־' + m('9') + '.', 'חלק את שניהם ב־' + m('3') + '.']
    },
    {
      mode: 'scene', tA: 'חבילת היחס',
      sub: 'בנה ' + m('40') + ' אסימונים ביחס ' + m('2 : 3') + ' — אדומים לכחולים.',
      tip: 'כל לחיצה מוסיפה חבילה שלמה: שני אדומים ושלושה כחולים.',
      aspect: [402, 265], alt: 'חבילות של שני עיגולים אדומים ושלושה ריבועים כחולים; טבלת חבילות, צבעים וסך הכול מתעדכנת עם הכפתורים',
      cue: 'הוסף חבילות עד ארבעים אסימונים ובדוק. הכפתורים נגישים גם במקלדת: Tab ו־Enter', cueDone: 'היחס נשמר. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'bundles', text: 'הוסף חבילה שלמה, וספור את הסכום בטבלה.' }, setup: bundleScene
    },
    {
      mode: 'quiz', tA: 'חלוקת סך ביחס',
      sub: 'מחלקים ' + m('117') + ' ק״ג ביחס ' + m('7 : 6') + '. כמה ק״ג בקבוצה הראשונה?',
      tip: 'כמה חלקים יש בסך הכול? מצא ערך חלק אחד, ואז כפל במספר החלקים של הקבוצה הראשונה.', btn: 'המשך ←',
      opts: [
        { t: '63 ק״ג', c: true, f: 'נכון: ' + m('7 + 6 = 13') + ' חלקים, ' + m('117 ÷ 13 = 9') + ', ו־' + m('7 × 9 = 63') + '. בקבוצה השנייה ' + m('54') + ', וביחד ' + m('117') + '.' },
        { t: '58.5 ק״ג', f: 'חילקת את הסך בשתי קבוצות במקום ב־' + m('13') + ' חלקי היחס. חלוקה שווה אינה היחס ' + m('7 : 6') + '.' },
        { t: '54 ק״ג', f: 'זה משקל הקבוצה השנייה, בעלת ששת החלקים. נשאלת על הראשונה.' },
        { t: '9 ק״ג', f: 'מצאת ערך של חלק אחד. בקבוצה הראשונה יש שבעה חלקים כאלה.' }
      ],
      win: 'מצוין. סך חלקים, ערך חלק, ואז כפל.', wrongSay: 'חלקי היחס מתחברים לסך חלקים. עם מה מחלקים את ' + '117' + '?',
      hints: ['כמה חלקים יש בסך הכול?', m('117 ÷ 13 = 9') + '. כעת כפל ב־' + m('7') + '.']
    },
    {
      mode: 'scene', tA: 'פרופורציה ישרה',
      sub: m('3') + ' מחברות עולות ' + m('12') + ' ₪. קבע מחיר ל־' + m('7') + ' מחברות ובדוק.',
      tip: 'מחיר ליחידה נשאר קבוע. קודם מצא מחיר של מחברת אחת.',
      aspect: [402, 270], alt: 'גרף מחיר מול מספר מחברות: ישר דרך הראשית, נקודות במחירים ידועים ועיגול נגרר של המחיר המוצע לשבע מחברות. טבלת ערכים מציגה את ההצעה',
      cue: 'קבע מחיר לשבע מחברות ובדוק. ' + HOW, cueDone: 'המחיר ליחידה נשמר. המשך ←', btn: 'המשך ←',
      nudge: { target: 'price', text: 'המחיר משתנה בארבעה שקלים בכל לחיצה או חץ. אחר כך לחץ בדוק.' }, setup: directScene
    },
    {
      mode: 'quiz', tA: 'קונים לפי משקל',
      sub: m('5') + ' ק״ג עולים ' + m('35') + ' ₪. כמה יעלו ' + m('8') + ' ק״ג באותו מחיר לק״ג?',
      tip: 'אין הנחת כמות או תשלום נוסף. מצא מחיר לקילוגרם אחד, ואז כפל במשקל.', btn: 'המשך ←',
      opts: [
        { t: '56 ₪', c: true, f: 'נכון: ' + m('35 ÷ 5 = 7') + ' שקלים לק״ג, ולכן ' + m('8 × 7 = 56') + ' שקלים.' },
        { t: '38 ₪', f: 'הוספת שלושה שקלים כי נוספו שלושה ק״ג. כל ק״ג נוסף עולה ' + m('7') + ' שקלים, לא שקל אחד.' },
        { t: '40 ₪', f: 'חיברת את המשקל ' + m('5') + ' למחיר. תחילה מוצאים מחיר לק״ג.' },
        { t: '280 ₪', f: m('35') + ' ש״ח הוא מחיר חמישה ק״ג, לא ק״ג אחד. קודם חלק ב־' + m('5') + '.' }
      ],
      win: 'מצוין. אותה מנה של מחיר ומשקל.', wrongSay: 'אל תחבר משקל למחיר. מצא קודם מחיר לק״ג.',
      hints: ['חשב כמה עולה קילוגרם אחד.', m('35 ÷ 5 = 7') + '. כעת חשב ' + m('8 × 7') + '.']
    },
    {
      mode: 'scene', tA: 'יחס והיקף מלבן',
      sub: 'אורך לרוחב ' + m('5 : 3') + ' והיקף ' + m('48') + ' ס״מ. בחר ערך חלק ובדוק.',
      tip: 'האורך הוא ' + '5' + ' חלקים והרוחב ' + '3' + ' חלקים. ההיקף כולל שני אורכים ושני רוחבים.',
      aspect: [402, 290], alt: 'מלבן ביחס חמש לשלוש. ידית על קו מ־1 עד 6 קובעת ערך חלק, והאורך, הרוחב וההיקף מתעדכנים יחד בטבלה',
      cue: 'מצא ערך חלק שנותן היקף 48 ובדוק. ' + HOW, cueDone: 'היחס וההיקף מתאימים. המשך ←', btn: 'המשך ←',
      nudge: { target: 'part', text: 'הגדל את ערך החלק בכפתור, או גרור את הידית, ובדוק את ההיקף.' }, setup: rectScene
    },
    {
      mode: 'quiz', tA: 'מלבן לפי יחס',
      sub: 'יחס האורך לרוחב במלבן הוא ' + m('5 : 3') + ' והיקפו ' + m('48') + ' ס״מ. מהם האורך והרוחב?',
      tip: 'התחל בחצי היקף, ואז חלק לפי שמונה חלקים.', btn: 'המשך ←',
      opts: [
        { t: m('15') + ' ס״מ ו־' + m('9') + ' ס״מ', c: true, f: 'נכון: ' + m('48 ÷ 2 = 24') + ', ' + m('24 ÷ 8 = 3') + ', ואז ' + m('5 × 3 = 15') + ' ו־' + m('3 × 3 = 9') + '. בדיקה: ' + m('2 × (15 + 9) = 48') + '.' },
        { t: m('30') + ' ס״מ ו־' + m('18') + ' ס״מ', f: 'חילקת את כל ההיקף ביחס. ההיקף מכיל שני אורכים ושני רוחבים; צריך להתחיל בחצי היקף.' },
        { t: m('12') + ' ס״מ ו־' + m('12') + ' ס״מ', f: 'ההיקף מתאים, אבל היחס הוא ' + m('1 : 1') + '. צריך לבדוק גם את היחס וגם את ההיקף.' },
        { t: m('9') + ' ס״מ ו־' + m('15') + ' ס״מ', f: 'הסכום נכון אבל הסדר הפוך: האורך הוא הרכיב של ' + m('5') + ', ולכן הוא הגדול.' }
      ],
      win: 'בדיוק. חצי היקף, ערך חלק, ואז בדיקה כפולה.', wrongSay: 'בדוק גם את היחס וגם את ההיקף.',
      hints: ['איזה סכום נותן חצי ההיקף?', 'כמה חלקים הם ' + m('5 + 3') + '?']
    },
    {
      mode: 'scene', tA: 'העשרה: פרופורציה הפוכה',
      sub: 'העבודה דורשת ' + m('24') + ' שעות־עובד. בחר עובדים כך שהעבודה תיקח ' + m('3') + ' שעות.',
      tip: 'העשרה, לא חובה: העבודה קבועה, ולכן יותר עובדים מקצרים את הזמן, בתנאים שכתובים מתחת למלבן.',
      aspect: [402, 290], alt: 'מלבן עבודה ששטחו קבוע: רוחב הוא מספר העובדים וגובה הוא מספר השעות. כפתורי עובדים משנים את הצורה בלי לשנות את המכפלה',
      cue: 'אפשר לדלג, או לבחור עובדים ולבדוק', cueDone: 'המכפלה נשמרת. אפשר להמשיך ←', btn: 'לסיכום ←', needDone: false,
      nudge: { target: 'workers', text: 'הוסף עובד ותראה איך גובה המלבן קטן.' }, setup: inverseScene
    },
    {
      mode: 'finish', tA: 'סיימת את סדנת היחסים',
      sub: 'בדקנו מה היחס משווה, מה ערך חלק ומה הכמות הנתונה. בכל פתרון בדקנו שוב גם את היחס וגם את הסך או ההיקף.',
      tip: 'כל הכבוד. קודם שאל מה נשמר, ורק אחר כך חשב.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'מה שתרגלנו כאן:', formula: 'ערך חלק: ' + m('T ÷ (a + b)') + ' · מחיר ליחידה: ' + m('y ÷ x = k')
    }
  ];

  window.NoamGame.boot({
    slug: 'sadnat-hayachasim', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'צמצום מסודר', math: '6 : 9 = 2 : 3' },
      { step: 4, name: 'חלוקה לפי יחס', math: 'T ÷ (a + b)' },
      { step: 6, name: 'מחיר ליחידה', math: 'y ÷ x = k' },
      { step: 8, name: 'יחס והיקף', math: '2(5u + 3u)' }
    ],
    bonus: {
      label: 'מכונת חלוקה לפי יחס', closeLabel: 'סגור את המכונה', hint: 'מצא ערך חלק, ואז כפל במספר החלקים של הקבוצה שנשאלת.',
      setup: function (box, ctx) {
        var ratioA = 4, ratioB = 5, part = 5, which = 0, guess = 0;
        function total() { return (ratioA + ratioB) * part; }
        function target() { return (which ? ratioB : ratioA) * part; }
        box.innerHTML = '<div class="bTitle">חלוקה לפי יחס</div>'
          + '<div class="bSub" data-question></div><div class="bChip" data-ratio dir="ltr"></div>'
          + '<input type="range" data-range min="0" max="45" step="1" value="0" aria-label="התשובה שלך: כמה בקבוצה שנשאלת" style="width:100%;min-height:44px;direction:ltr">'
          + '<div class="stepper" dir="ltr" style="align-self:stretch;justify-content:center">'
          + '<button type="button" data-delta="-5" aria-label="הפחת חמש">−5</button>'
          + '<button type="button" data-delta="-1" aria-label="הפחת אחד">−1</button>'
          + '<span class="var math" dir="ltr" data-guess>0</span>'
          + '<button type="button" data-delta="1" aria-label="הוסף אחד">+1</button>'
          + '<button type="button" data-delta="5" aria-label="הוסף חמש">+5</button></div>'
          + '<div class="bForms" data-calculation dir="ltr" hidden></div><div class="bOk" data-feedback hidden></div>'
          + '<button type="button" class="bDice" style="min-width:44px;min-height:44px" data-check>בדוק</button>'
          + '<button type="button" class="bDice" style="min-width:44px;min-height:44px" data-new>תרגיל חדש</button>';
        var question = box.querySelector('[data-question]');
        var ratioChip = box.querySelector('[data-ratio]');
        var guessNode = box.querySelector('[data-guess]');
        var calculation = box.querySelector('[data-calculation]');
        var feedback = box.querySelector('[data-feedback]');
        var range = box.querySelector('[data-range]');
        var buttons = [].slice.call(box.querySelectorAll('[data-delta]'));
        buttons.forEach(function (b) { b.style.minWidth = b.style.minHeight = '44px'; });
        function refreshBonus(keepFeedback) {
          question.innerHTML = 'חלק ' + ltr(total()) + ' אסימונים ביחס ' + ltr(ratioA + ' : ' + ratioB) + '. כמה בקבוצה ה' + (which ? 'שנייה' : 'ראשונה') + '?';
          ratioChip.textContent = ratioA + ' : ' + ratioB;
          guessNode.textContent = String(guess);
          range.max = String(total());
          range.value = String(guess);
          range.setAttribute('aria-valuetext', guess + ' מתוך ' + total());
          if (!keepFeedback) { calculation.hidden = true; feedback.hidden = true; }
        }
        function setGuess(value) {
          guess = bounded(value, 0, total());
          ctx.sfx('tick');
          refreshBonus(false);
        }
        buttons.forEach(function (button) {
          button.addEventListener('click', function () { setGuess(guess + Number(button.getAttribute('data-delta'))); });
        });
        range.addEventListener('input', function () { setGuess(Number(range.value)); });
        function check() {
          var answer = target(), other = (which ? ratioA : ratioB) * part;
          feedback.hidden = false;
          if (guess === answer) {
            feedback.innerHTML = 'נכון. ערך חלק ' + ltr(part) + ', הקבוצה שנשאלה ' + ltr(answer) + '.';
            feedback.style.color = PAL.good;
            calculation.innerHTML = '<div class="math" dir="ltr">' + total() + ' ÷ (' + ratioA + ' + ' + ratioB + ') = ' + part + '</div>'
              + '<div class="math" dir="ltr">' + part + ' × ' + ratioA + ' = ' + (part * ratioA) + ' , ' + part + ' × ' + ratioB + ' = ' + (part * ratioB) + '</div>'
              + '<div class="math" dir="ltr">' + (part * ratioA) + ' + ' + (part * ratioB) + ' = ' + total() + '</div>';
            calculation.hidden = false;
            ctx.sfx('correct');
            return;
          }
          calculation.hidden = true;
          if (guess === part) feedback.innerHTML = 'זה ערך חלק אחד בלבד. הקבוצה שנשאלה מכילה ' + ltr((which ? ratioB : ratioA)) + ' חלקים כאלה.';
          else if (guess === other) feedback.innerHTML = 'זו הקבוצה השנייה לפי השאלה, והחלפת בין הקבוצות. בדוק איזו קבוצה נשאלת.';
          else if (2 * guess === total()) feedback.innerHTML = 'חילקת חצי־חצי. זה יחס ' + ltr('1 : 1') + ', לא ' + ltr(ratioA + ' : ' + ratioB) + '.';
          else feedback.innerHTML = 'עוד לא. חלק את הסך ב־' + ltr(ratioA + ' + ' + ratioB) + ' למציאת ערך חלק, ואז כפל במספר החלקים של הקבוצה שנשאלת.';
          feedback.style.color = PAL.dark;
          ctx.sfx('error');
        }
        box.querySelector('[data-check]').addEventListener('click', check);
        range.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
        });
        box.querySelector('[data-new]').addEventListener('click', function () {
          ratioA = 1 + Math.floor(Math.random() * 7);
          ratioB = 1 + Math.floor(Math.random() * 6);
          if (ratioB >= ratioA) ratioB += 1;
          part = 2 + Math.floor(Math.random() * 8);
          which = Math.floor(Math.random() * 2);
          guess = 0;
          ctx.sfx('click');
          refreshBonus(false);
        });
        refreshBonus(false);
      }
    }
  });
}());
