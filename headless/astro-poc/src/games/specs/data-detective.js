/**
 * בלש הנתונים — חוקרים ממוצע, חציון, שכיח, טווח וטבלאות שכיחות.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var GOOD = '#1d7a46', BAD = '#b91c1c', MUTED = '#475569', WARM = '#b45309';
  var W = 402, H = 230;

  function num(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
  function textSvg(x, y, value, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" font-weight="700" fill="' + (color || INK) + '" text-anchor="' + (anchor || 'middle') + '">' + value + '</text>';
  }

  /* Step 1: place every observation on the value axis, then identify the median. */
  function medianScene(ctx) {
    var raw = [2, 4, 3, 7, 4];
    var placed = [null, null, null, null, null];
    var chosen = -1, cursorValue = 2, selectedMedian = null, complete = false;
    var axisY = 168, firstX = 70, gapX = 52;
    function xFor(v) { return firstX + (v - 2) * gapX; }
    function nearestValue(x) { return clamp(Math.round((x - firstX) / gapX) + 2, 2, 7); }
    function renderPoints() {
      var stack = {};
      raw.forEach(function (v, i) {
        var group = ctx.el('datum' + i);
        var isPlaced = placed[i] !== null;
        var x = isPlaced ? xFor(placed[i]) : 52 + i * 74;
        var y = isPlaced ? axisY - 18 - (stack[placed[i]] || 0) * 24 : 50;
        if (isPlaced) stack[placed[i]] = (stack[placed[i]] || 0) + 1;
        group.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
        group.style.cursor = isPlaced ? 'default' : 'grab';
        group.setAttribute('aria-label', 'תצפית ' + (i + 1) + ', ערך ' + m(String(v)) + (isPlaced ? ', הונחה על הציר' : ', עדיין לא הונחה') + '; חצים בוחרים ערך ו־Enter מניח');
        group.querySelector('.dotFace').setAttribute('r', isPlaced ? '20' : '29');
        group.querySelector('.dotFace').setAttribute('stroke', i === chosen ? WARM : (isPlaced ? GOOD : '#fff'));
        group.querySelector('.dotValue').textContent = String(v);
      });
      var cursor = ctx.el('cursorMark');
      cursor.setAttribute('cx', chosen >= 0 ? xFor(cursorValue) : -30);
      cursor.setAttribute('visibility', chosen >= 0 && placed[chosen] === null ? 'visible' : 'hidden');
      ctx.el('axisPlaced').textContent = String(placed.filter(function (v) { return v !== null; }).length);
      if (placed.every(function (v) { return v !== null; })) {
        var sorted = placed.slice().sort(function (a, b) { return a - b; });
        ctx.caption('אחרי מיון: ' + m(sorted.join(', ')) + ' · בחר את הערך שבאמצע');
      } else if (chosen >= 0) {
        ctx.caption('התצפית שנבחרה: ' + m(String(raw[chosen])) + ' · הערך המבוקש: ' + m(String(cursorValue)));
      } else ctx.caption('הנח את כל חמש התצפיות על ציר הערכים');
    }
    function placeDatum(index, value) {
      if (index < 0 || index >= raw.length || placed[index] !== null) return;
      if (value !== raw[index]) {
        ctx.sfx('error');
        ctx.note('התצפית שנבחרה היא ' + m(String(raw[index])) + '. הנח אותה מעל אותו ערך בציר; שתי התצפיות שערכן ' + m('4') + ' נשארות נפרדות.');
        return;
      }
      placed[index] = value;
      chosen = -1;
      ctx.sfx('tick');
      renderPoints();
      if (placed.every(function (v) { return v !== null; })) {
        ctx.note('כל חמש התצפיות על הציר. סדר אותן בראש: ' + m('2, 3, 4, 4, 7') + '. שתי התצפיות השוות ל־' + m('4') + ' נספרות פעמיים.');
      } else ctx.note('הערך הונח. כל נקודה היא תצפית נפרדת; המשך לערך הבא.');
    }
    function chooseSample(index) {
      if (placed[index] !== null) {
        ctx.note('התצפית הזו כבר מונחת על הציר. בחר תצפית שעדיין למעלה.');
        return;
      }
      chosen = index;
      cursorValue = raw[index];
      ctx.sfx('click');
      renderPoints();
      ctx.note('נבחרה תצפית ' + m(String(index + 1)) + ' שערכה ' + m(String(raw[index])) + '. מקם אותה בערך המתאים.');
    }
    function answerMedian(value) {
      if (!placed.every(function (v) { return v !== null; })) {
        ctx.sfx('error');
        ctx.note('תחילה הנח את כל התצפיות על הציר; החציון נקבע רק אחרי שממיינים את כולן.');
        return;
      }
      selectedMedian = value;
      if (value !== 4) {
        ctx.sfx('error');
        ctx.note('כמעט. אחרי מיון יש חמש תצפיות, ולכן החציון הוא הערך השלישי, לא הממוצע ולא הערך הגדול ביותר.');
        return;
      }
      if (complete) return;
      complete = true;
      ctx.sfx('correct');
      ctx.note('נכון: ' + m('2, 3, 4, 4, 7') + '. התצפית האמצעית היא ' + m('4') + '; שתי תצפיות בערך ' + m('4') + ' נשארות שתיים.', 'good');
      ctx.solved();
    }
    function sampleSvg(i) {
      return '<g id="datum' + i + '" tabindex="0" role="button" aria-label="תצפית ' + (i + 1) + ', ערך ' + raw[i]
        + '; חצים בוחרים ערך ו־Enter מניח" style="cursor:grab"><circle class="dotFace" r="29" fill="' + SOFT
        + '" stroke="#fff" stroke-width="3"/><text class="dotValue" x="0" y="6" direction="ltr" font-family="Secular One, sans-serif"'
        + ' font-size="17" font-weight="700" fill="' + INK + '" text-anchor="middle">' + raw[i] + '</text></g>';
    }
    var svg = '<rect x="24" y="18" width="354" height="72" rx="16" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>'
      + '<text x="201" y="35" direction="rtl" font-family="Heebo, sans-serif" font-size="12" font-weight="700" fill="' + MUTED + '" text-anchor="middle">הנתונים כפי שנאספו — כל נקודה נשארת תצפית</text>'
      + '<line x1="48" y1="' + axisY + '" x2="354" y2="' + axisY + '" stroke="' + INK + '" stroke-width="2.5"/>';
    for (var tick = 2; tick <= 7; tick += 1) {
      svg += '<line x1="' + xFor(tick) + '" y1="' + (axisY - 7) + '" x2="' + xFor(tick) + '" y2="' + (axisY + 8) + '" stroke="' + INK + '" stroke-width="1.5"/>'
        + textSvg(xFor(tick), axisY + 27, String(tick), 15, MUTED);
    }
    svg += '<text x="201" y="220" direction="rtl" font-family="Heebo, sans-serif" font-size="12" font-weight="700" fill="' + MUTED + '" text-anchor="middle">על הציר: <tspan id="axisPlaced">0</tspan> מתוך 5 תצפיות</text>'
      + '<circle id="cursorMark" cy="' + (axisY - 42) + '" r="6" fill="' + WARM + '" visibility="hidden"/>';
    raw.forEach(function (_, i) { svg += sampleSvg(i); });
    ctx.draw(svg);
    var picks = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(5,minmax(44px,1fr));gap:6px">'
      + raw.map(function (v, i) { return '<button type="button" id="samplePick' + i + '" data-sample="' + i + '" aria-label="בחר תצפית ' + (i + 1) + ' שערכה ' + v
        + '" style="min-height:44px;min-width:44px;border:2px solid ' + LINE + ';border-radius:12px;background:#fff;color:' + INK + ';font-family:Secular One,sans-serif;font-size:17px">'
        + 'ת' + (i + 1) + ': ' + v + '</button>'; }).join('') + '</div>');
    picks.querySelectorAll('[data-sample]').forEach(function (button) {
      button.addEventListener('click', function () { chooseSample(Number(button.getAttribute('data-sample'))); });
    });
    raw.forEach(function (_, i) {
      var node = ctx.el('datum' + i);
      node.addEventListener('click', function () { chooseSample(i); });
      node.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          if (placed[i] !== null) return;
          chosen = i;
          cursorValue = clamp(cursorValue + (event.key === 'ArrowRight' ? 1 : -1), 2, 7);
          renderPoints();
          ctx.note('ערך הבחירה עכשיו ' + m(String(cursorValue)) + '. לחץ Enter כדי להניח; התצפית המקורית היא ' + m(String(raw[i])) + '.');
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          placeDatum(i, cursorValue);
        }
      });
    });
    for (var v = 2; v <= 7; v += 1) {
      (function (axisValue) {
        ctx.button('ערך ' + m(String(axisValue)), function () { placeDatum(chosen, axisValue); }, { id: 'axis' + axisValue, ghost: true });
      }(v));
    }
    [3, 4, 7].forEach(function (value) {
      ctx.button('חציון ' + m(String(value)), function () { answerMedian(value); }, { id: 'median' + value, ghost: true });
    });
    ctx.register('median', ctx.el('datum2'));
    var dragIndex = -1, dragY = 0;
    ctx.drag(ctx.svg, {
      start: function (x, y) {
        dragIndex = -1; dragY = y;
        if (y > 95) return;
        var best = 0;
        for (var i = 0; i < raw.length; i += 1) {
          var d = Math.abs(x - (52 + i * 74));
          if (d < Math.abs(x - (52 + best * 74))) best = i;
        }
        if (placed[best] === null) { dragIndex = best; chooseSample(best); }
      },
      move: function (x, y) {
        if (dragIndex < 0) return;
        dragY = y; cursorValue = nearestValue(x); renderPoints();
      },
      end: function () {
        if (dragIndex >= 0 && dragY > 105) placeDatum(dragIndex, cursorValue);
        dragIndex = -1;
      }
    });
    ctx.note('בחר תצפית והנח אותה על ערכה בציר. בגרירה, בכפתורים או בחיצים — ושמור גם את שתי התצפיות שערכן 4.');
    renderPoints();
  }

  /* Step 3: construct a frequency table, then read the cumulative count to 2. */
  function frequencyScene(ctx) {
    var counts = [0, 0, 0], checked = false, done = false;
    function tableSvg() {
      var cols = [90, 201, 312], rows = [64, 116, 168];
      var out = '<rect x="30" y="20" width="342" height="188" rx="14" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>';
      out += '<text x="' + cols[0] + '" y="43" direction="rtl" font-family="Heebo,sans-serif" font-size="13" font-weight="700" fill="' + MUTED + '" text-anchor="middle">ערך</text>'
        + '<text x="' + cols[1] + '" y="43" direction="rtl" font-family="Heebo,sans-serif" font-size="13" font-weight="700" fill="' + MUTED + '" text-anchor="middle">שכיחות</text>'
        + '<text x="' + cols[2] + '" y="43" direction="rtl" font-family="Heebo,sans-serif" font-size="13" font-weight="700" fill="' + MUTED + '" text-anchor="middle">מצטברת</text>';
      for (var r = 0; r < 3; r += 1) {
        out += '<line x1="46" y1="' + (rows[r] + 15) + '" x2="356" y2="' + (rows[r] + 15) + '" stroke="' + LINE + '" stroke-width="1"/>'
          + textSvg(cols[0], rows[r], String(r + 1), 17, MAIN)
          + textSvg(cols[1], rows[r], checked ? String(counts[r]) : '·', 17, GOOD)
          + textSvg(cols[2], rows[r], checked ? String(counts.slice(0, r + 1).reduce(function (a, b) { return a + b; }, 0)) : '·', 17, WARM);
      }
      return out;
    }
    function redraw() { ctx.draw(tableSvg()); }
    ctx.draw(tableSvg());
    function setCount(index, value) {
      counts[index] = clamp(value, 0, 6);
      checked = false;
      var control = ctx.el('countValue' + index);
      control.textContent = String(counts[index]);
      control.setAttribute('aria-valuenow', String(counts[index]));
      control.setAttribute('aria-valuetext', counts[index] + ' תצפיות');
      redraw();
      ctx.caption('השכיחויות שהוזנו: ' + m(counts.join(', ')) + ' · סך הכול ' + m(String(counts.reduce(function (a, b) { return a + b; }, 0))));
      ctx.note('כל תצפית צריכה להיספר פעם אחת. השווה את שלוש השכיחויות לרשימת הנתונים.');
    }
    var html = '<div class="sceneStrip" style="grid-template-columns:repeat(3,minmax(86px,1fr));gap:8px">'
      + [1, 2, 3].map(function (value, index) {
        return '<div class="unit" style="justify-content:center;flex-wrap:wrap"><b style="font-size:13px">ערך ' + value + '</b>'
          + '<button type="button" data-count-down="' + index + '" aria-label="הפחת שכיחות של ערך ' + value + '" style="min-width:44px;min-height:44px">−</button>'
          + '<span id="countValue' + index + '" role="spinbutton" tabindex="0" aria-label="שכיחות של ערך ' + value + '" aria-valuemin="0" aria-valuemax="6" aria-valuenow="0"'
          + ' aria-valuetext="0 תצפיות" style="box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;font-family:Secular One,sans-serif;font-size:20px" data-count-value="' + index + '">0</span>'
          + '<button type="button" data-count-up="' + index + '" aria-label="הוסף שכיחות של ערך ' + value + '" style="min-width:44px;min-height:44px">+</button></div>';
      }).join('') + '</div>';
    var controls = ctx.extra(html);
    controls.querySelectorAll('[data-count-up],[data-count-down]').forEach(function (button) {
      button.addEventListener('click', function () {
        var i = Number(button.getAttribute('data-count-up') || button.getAttribute('data-count-down'));
        var delta = button.hasAttribute('data-count-up') ? 1 : -1;
        setCount(i, counts[i] + delta);
      });
    });
    [0, 1, 2].forEach(function (index) {
      ctx.el('countValue' + index).addEventListener('keydown', function (event) {
        var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
        if (!delta) return;
        event.preventDefault(); setCount(index, counts[index] + delta);
      });
    });
    ctx.register('freqControls', controls);
    ctx.button('בדוק שכיחויות', function () {
      var total = counts.reduce(function (a, b) { return a + b; }, 0);
      if (total !== 6) {
        ctx.sfx('error');
        ctx.note('סך השכיחויות הוא ' + m(String(total)) + ', אבל נאספו ' + m('6') + ' תצפיות. בדוק אם דילגת על ערך או ספרת אותו פעמיים.');
        return;
      }
      if (counts[0] !== 1 || counts[1] !== 2 || counts[2] !== 3) {
        ctx.sfx('error');
        ctx.note('הסכום נכון, אך השכיחויות אינן במקום הנכון. ברשימה הערך ' + m('1') + ' מופיע פעם אחת, ' + m('2') + ' פעמיים ו־' + m('3') + ' שלוש פעמים.');
        return;
      }
      checked = true; redraw();
      ctx.sfx('correct');
      ctx.note('הטבלה נכונה: ' + m('1, 2, 3') + ' מופיעים ' + m('1, 2, 3') + ' פעמים בהתאמה. כעת קרא את המצטברת עד ערך 2.', 'good');
      ctx.caption('שכיחות מצטברת עד 2 = שכיחות של 1 ועוד שכיחות של 2');
    }, { id: 'frequencyCheck', target: 'freqCheck' });
    [2, 3, 4].forEach(function (value) {
      ctx.button('מצטברת עד 2: ' + m(String(value)), function () {
        if (!checked) { ctx.sfx('error'); ctx.note('קודם בדוק את טבלת השכיחויות; המצטברת היא סכום השורות עד הערך המבוקש.'); return; }
        if (value !== 3) {
          ctx.sfx('error');
          ctx.note(value === 2 ? 'השתמשת רק בשכיחות של ערך 2. מצטברת עד 2 כוללת גם את שכיחות ערך 1.' : 'צירפת יותר מדי: עד 2 כוללים רק את הערכים 1 ו־2, לא את 3.');
          return;
        }
        if (done) return;
        done = true; ctx.sfx('correct');
        ctx.note('נכון: ' + m('1 + 2 = 3') + '. השכיחות המצטברת עד 2 היא שלוש תצפיות.', 'good');
        ctx.solved();
      }, { id: 'cum' + value, ghost: true });
    });
    ctx.caption('השלם שכיחות לכל ערך; המצטברת נסכמת מלמעלה עד השורה המבוקשת');
    ctx.note('ברשימה יש שש תצפיות. הזן את השכיחות לכל ערך בכפתורי הפלוס והמינוס או בחיצים.');
  }

  /* Step 5: choose the suitable centre measure and compute the range. */
  function rangeScene(ctx) {
    var measure = '', range = 0, done = false;
    var data = [4, 5, 5, 8, 10];
    function update() {
      ctx.el('rangeRead').textContent = String(range);
      ctx.el('rangeRead').setAttribute('aria-valuenow', String(range));
      ctx.caption(measure === 'mode' ? 'הטווח: ' + m('10 − 4') + ' = ' + m(String(range)) : 'בחר תחילה מדד מתאים לשאלה; אחר כך חשב גדול פחות קטן');
    }
    function chooseMeasure(value) {
      measure = value;
      if (value === 'mode') {
        ctx.sfx('correct');
        ctx.note('נכון: השכיח עונה על השאלה איזה ערך מופיע הכי הרבה. הערך 5 מופיע פעמיים. עכשיו חשב את הטווח.','good');
      } else {
        ctx.sfx('error');
        ctx.note(value === 'mean' ? 'הממוצע מתאר את סכום הערכים חלקי מספרם; הוא לא מזהה מה הופיע הכי הרבה.' : 'החציון הוא הערך האמצעי אחרי מיון; הוא לא אומר איזה ערך הופיע הכי הרבה.');
      }
      update();
    }
    function checkRange() {
      if (measure !== 'mode') {
        ctx.sfx('error'); ctx.note('ראשית בחר שכיח: השאלה היא איזה ערך מופיע בתדירות הגבוהה ביותר.'); return;
      }
      if (range !== 6) {
        ctx.sfx('error');
        ctx.note(range === 10 ? 'בחרת את הערך הגדול ביותר, אבל טווח אינו המקסימום לבדו. הפחת ממנו את הערך הקטן ביותר.' : 'הטווח הוא הגדול פחות הקטן: ' + m('10 − 4') + '. בדוק את החיסור.');
        return;
      }
      if (done) return;
      done = true; ctx.sfx('correct');
      ctx.note('מעולה: לשאלה על הערך שמופיע הכי הרבה בוחרים שכיח; כאן הוא 5. הטווח הוא ' + m('10 − 4 = 6') + '.', 'good');
      ctx.solved();
    }
    var svg = '<rect x="24" y="32" width="354" height="150" rx="16" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>'
      + '<text x="201" y="57" direction="rtl" font-family="Heebo,sans-serif" font-size="13" font-weight="700" fill="' + MUTED + '" text-anchor="middle">חמש תצפיות — סרט נתונים</text>'
      + '<line x1="54" y1="123" x2="348" y2="123" stroke="' + LINE + '" stroke-width="3"/>';
    data.forEach(function (value, index) {
      var x = 64 + index * 68;
      svg += '<circle cx="' + x + '" cy="123" r="21" fill="' + (value === 5 ? '#fdf0d8' : SOFT) + '" stroke="' + (value === 5 ? WARM : MAIN) + '" stroke-width="2.5"/>'
        + textSvg(x, 129, String(value), 17, INK);
    });
    svg += '<path d="M64 159 v9 H336 v-9" fill="none" stroke="' + GOOD + '" stroke-width="2.5"/>'
      + '<text x="64" y="194" direction="ltr" font-family="Secular One,sans-serif" font-size="12" fill="' + GOOD + '" text-anchor="middle">min</text>'
      + '<text x="336" y="194" direction="ltr" font-family="Secular One,sans-serif" font-size="12" fill="' + GOOD + '" text-anchor="middle">max</text>';
    ctx.draw(svg);
    ['mean', 'median', 'mode'].forEach(function (kind) {
      var label = kind === 'mean' ? 'ממוצע' : kind === 'median' ? 'חציון' : 'שכיח';
      ctx.button(label, function () { chooseMeasure(kind); }, { id: 'metric-' + kind, ghost: true });
    });
    var box = ctx.extra('<div class="sceneStrip" style="display:flex;flex-direction:column;gap:10px">'
      + '<b>חשב טווח: הערך הגדול פחות הערך הקטן</b>'
      + '<div class="stepper"><div class="unit" dir="ltr">'
      + '<button type="button" data-range="-1" aria-label="הפחת 1 מהטווח" style="min-width:44px;min-height:44px">−</button>'
      + '<span id="rangeRead" role="spinbutton" tabindex="0" aria-label="הערך המשוער של הטווח" aria-valuemin="0" aria-valuemax="12" aria-valuenow="0" aria-valuetext="0" class="var math" style="box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px">0</span>'
      + '<button type="button" data-range="1" aria-label="הוסף 1 לטווח" style="min-width:44px;min-height:44px">+</button></div></div></div>');
    box.querySelectorAll('[data-range]').forEach(function (button) {
      button.addEventListener('click', function () { range = clamp(range + Number(button.getAttribute('data-range')), 0, 12); update(); });
    });
    ctx.el('rangeRead').addEventListener('keydown', function (event) {
      var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
      if (!delta) return;
      event.preventDefault(); range = clamp(range + delta, 0, 12); update();
    });
    ctx.button('בדוק מדד וטווח', checkRange, { id: 'rangeCheck', target: 'rangeCheck' });
    ctx.register('range', box);
    ctx.note('איזה מדד עונה על „איזה ערך מופיע הכי הרבה?” אחר כך מצא את ההפרש בין הקטן לגדול.');
    update();
  }

  var steps = [
    {
      mode: 'intro', tA: 'בלשי הנתונים', sub: 'חוקרים מה מספרים הנתונים — ומה כל מדד עונה.',
      tip: 'שלום, אני אליהו. נבדוק איך מספרים קטנים מספרים סיפור, ואיזה מדד מתאים לכל שאלה.',
      emoji: '🔎', eq: 'ממוצע · חציון · שכיח · טווח',
      note: 'בסצנה הראשונה אפשר לסדר נקודות בגרירה, בכפתורים או בחיצים; בשאר הסצנות משתמשים בכפתורים ובחיצים. נשאל כמה ספרים קראו תלמידים, ונלמד גם שכיחויות יחסיות ומצטברות.',
      cue: 'מוכן להתחיל בחקירה?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מסדרים נתונים ומוצאים חציון',
      sub: 'הנתונים: ' + m('2, 4, 3, 7, 4') + '. הנח כל תצפית על הערך שלה בציר, אחר כך בחר את החציון. בגרירה, בכפתורים או בחיצים.',
      tip: 'מיינו את כל התצפיות, גם אם יש ערכים שווים. החציון הוא הערך האמצעי אחרי המיון.',
      cue: 'הנח חמש תצפיות על ציר הערכים ובחר את החציון', cueDone: 'מצאת את החציון ושמרת על כל התצפיות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'רשימת חמש תצפיות וציר ערכים מ־2 עד 7. כל תצפית מסומנת בנפרד, גם שתי התצפיות שערכן 4.',
      nudge: { target: 'scene', text: 'בחר תצפית והעבר אותה אל ערכה בציר. אחרי מיון בחר את הערך האמצעי.' }, setup: medianScene
    },
    {
      mode: 'quiz', tA: 'מהו הממוצע?', sub: 'ארבעה תלמידים קראו ' + m('2, 4, 6, 8') + ' ספרים. מהו מספר הספרים הממוצע?',
      tip: 'חבר את כל הערכים, ואז חלק במספר התלמידים — ארבעה.', btn: 'המשך ←', win: 'נכון. ממוצע הוא סכום הערכים חלקי מספר הערכים.',
      wrongSay: 'התחל בסכום הספרים, ואל תשכח לחלק בארבעה תלמידים.',
      opts: [
        { t: m('4'), f: 'זה החציון שבין 4 ל־6; הממוצע מתקבל מסכום כל ארבעת הערכים חלקי ארבעה.' },
        { t: m('20'), f: 'זה סכום הספרים, לא הממוצע. צריך לחלק את הסכום במספר התלמידים.' },
        { t: m('5'), c: true, f: 'נכון: ' + m('(2 + 4 + 6 + 8) ÷ 4 = 20 ÷ 4 = 5') + ' ספרים בממוצע.' },
        { t: m('8'), f: 'בחרת בערך הגדול ביותר. הממוצע משתמש בכל הערכים ומחלק את הסכום בארבעה.' }
      ],
      hints: ['הממוצע אינו הערך הגדול ביותר או הסכום כולו.', 'חבר: ' + m('2 + 4 + 6 + 8 = 20') + '.', 'חלק את הסכום ' + m('20') + ' במספר הערכים, ' + m('4') + '.' ]
    },
    {
      mode: 'scene', tA: 'מרשימה לטבלת שכיחויות',
      sub: 'ברשימה ' + m('1, 2, 2, 3, 3, 3') + '. השלם כמה פעמים מופיע כל ערך, בדוק, ואז קרא את המצטברת עד 2.',
      tip: 'שכיחות היא מספר ההופעות. שכיחות מצטברת עד ערך מסוים כוללת את השורות עד אליו.',
      cue: 'הזן שכיחויות ובחר את המצטברת עד 2', cueDone: 'הטבלה והמצטברת נכונות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'טבלה לשלושה ערכים: עמודות של ערך, שכיחות ושכיחות מצטברת. שכיחויות ההתחלה ריקות.',
      nudge: { target: 'freqControls', text: 'הזן שכיחות לכל אחד משלושת הערכים, בדוק, ואז חבר את השורות עד 2.' }, setup: frequencyScene
    },
    {
      mode: 'quiz', tA: 'מהו השכיח?', sub: 'בנתונים ' + m('1, 2, 2, 3, 3, 3') + ', איזה ערך מופיע הכי הרבה?',
      tip: 'השכיח הוא הערך שמופיע במספר הפעמים הגדול ביותר.', btn: 'המשך ←', win: 'בדיוק. השכיח הוא הערך בעל השכיחות הגבוהה ביותר.',
      wrongSay: 'בדוק את מספר ההופעות של כל ערך — לא את גודלו.',
      opts: [
        { t: m('1'), f: 'הערך 1 מופיע פעם אחת בלבד; השכיח צריך להופיע יותר מכל ערך אחר.' },
        { t: m('2'), f: 'הערך 2 מופיע פעמיים, אך ערך 3 מופיע שלוש פעמים.' },
        { t: m('2') + ' ו־' + m('3'), f: 'ערך 2 מופיע פעמיים וערך 3 שלוש פעמים, לכן אין כאן שוויון בשכיחויות.' },
        { t: m('3'), c: true, f: 'נכון: 3 מופיע שלוש פעמים, יותר מ־2 שמופיע פעמיים ומ־1 שמופיע פעם אחת.' }
      ],
      hints: ['השווה שכיחויות, לא את גודל הערכים.', 'המספר 1 מופיע פעם אחת ו־2 מופיע פעמיים.', 'המספר 3 מופיע שלוש פעמים — המספר הגדול ביותר של הופעות.']
    },
    {
      mode: 'scene', tA: 'איזה מדד מתאים ומהו הטווח?',
      sub: 'בסרט הנתונים: ' + m('4, 5, 5, 8, 10') + '. בחר מדד לשאלה „איזה ערך מופיע הכי הרבה?”, ואז חשב את הטווח בכפתורים או בחיצים.',
      tip: 'התאם את המדד לשאלה. טווח מתקבל מהערך הגדול פחות הערך הקטן.',
      cue: 'בחר שכיח, חשב טווח ובדוק', cueDone: 'המדד והטווח נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'סרט נתונים עם חמש נקודות: 4, 5, 5, 8, 10. הערך הקטן והגדול מסומנים כקצות הטווח.',
      nudge: { target: 'range', text: 'ל„איזה ערך מופיע הכי הרבה?” בחר שכיח. לטווח הפחת את הקטן מהגדול.' }, setup: rangeScene
    },
    {
      mode: 'quiz', tA: 'שכיחות יחסית', sub: 'בטבלה יש ' + m('20') + ' תצפיות. חמש מהן בקטגוריה מסוימת. מה השכיחות היחסית באחוזים?',
      tip: 'השכיחות היחסית היא החלק מתוך כלל התצפיות. חלק חמש בעשרים והפוך לאחוזים.',
      btn: 'המשך ←', win: 'נכון. שכיחות יחסית היא השכיחות חלקי הסך הכול, באחוזים.',
      wrongSay: 'חלק את השכיחות במספר התצפיות הכולל, לא להפך.',
      opts: [
        { t: m('25%'), c: true, f: 'נכון: ' + m('5 ÷ 20 = 0.25 = 25%') + '. חמש מתוך עשרים הן רבע.' },
        { t: m('5%'), f: 'השתמשת בשכיחות עצמה כאילו היא אחוז. צריך לחלק בעשרים ולהכפיל במאה.' },
        { t: m('15%'), f: 'חישבת את מה שנשאר מחוץ לקטגוריה: חמש עשרה מתוך עשרים, ולא את חמש שבקטגוריה.' },
        { t: m('400%'), f: 'הפכת את סדר החלוקה. חלק את השכיחות 5 בסך הכול 20, לא 20 ב־5.' }
      ],
      hints: ['האחוז מתאר איזה חלק מתוך כל עשרים התצפיות.', 'חלק ' + m('5') + ' ב־' + m('20') + '.', 'רבע מן השלם הוא ' + m('25%') + '; בדוק ש־' + m('5 ÷ 20') + ' שווה לרבע.']
    },
    {
      mode: 'quiz', tA: 'קוראים שכיחות מצטברת', sub: 'בגרף עמודות השכיחויות לפי הסדר הן ' + m('2, 5, 3') + '. מהי השכיחות המצטברת עד העמודה השנייה?',
      tip: 'מצטברת עד העמודה השנייה כוללת את הראשונה ואת השנייה, אך לא את השלישית.',
      btn: 'לסיכום ←', win: 'נכון. מחברים את השכיחויות מההתחלה עד העמודה המבוקשת.',
      wrongSay: 'הצטברות פירושה לחבר את כל העמודות עד המקום המבוקש.',
      opts: [
        { t: m('5'), f: 'זו השכיחות של העמודה השנייה לבדה. מצטברת כוללת גם את העמודה הראשונה.' },
        { t: m('10'), f: 'חיברת את כל שלוש העמודות, אך ביקשו עד השנייה בלבד.' },
        { t: m('7'), c: true, f: 'נכון: עד העמודה השנייה מחברים ' + m('2 + 5 = 7') + '. את השלישית לא כוללים.' },
        { t: m('3'), f: 'זו השכיחות של העמודה השלישית; היא אינה חלק מהמצטברת עד השנייה.' }
      ],
      hints: ['מצטברת מתחילה בעמודה הראשונה.', 'כלול את העמודה הראשונה והשנייה בלבד.', 'חשב ' + m('2 + 5') + '; אל תצרף את השכיחות השלישית ' + m('3') + '.' ]
    },
    {
      mode: 'finish', tA: 'החקירה הושלמה', sub: 'המדד הנכון תלוי בשאלה ששואלים על הנתונים.',
      tip: 'כל הכבוד, בלש הנתונים. עכשיו אתה יודע לבחור מדד, לסכם ולקרוא שכיחויות.',
      cue: 'אפשר לתרגל או לחקור שוב', btn: 'שחק שוב ↻', finalLead: 'שלושת הכללים של החקירה:',
      formula: 'ממוצע = סכום הערכים חלקי מספרם · חציון = האמצעי אחרי מיון · שכיח = הערך שמופיע הכי הרבה · טווח = גדול − קטן · שכיחות יחסית = שכיחות חלקי סך הכול'
    }
  ];

  window.NoamGame.boot({
    slug: 'data-detective', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב ממוצע', math: '(2 + 4 + 6 + 8) ÷ 4 = 5' },
      { step: 4, name: 'מציאת שכיח', math: '3' },
      { step: 6, name: 'שכיחות יחסית', math: '5 ÷ 20 = 25%' },
      { step: 7, name: 'שכיחות מצטברת', math: '2 + 5 = 7' }
    ],
    bonus: {
      label: 'מכונת תרגול נתונים 🎲', closeLabel: 'סגור את המכונה',
      hint: 'מגרילים מערך קצר, עונים על מדד חדש ומגלים דרך חישוב.',
      setup: function (box, ctx) {
        var kinds = ['mean', 'median', 'mode', 'range'];
        var labels = { mean: 'ממוצע', median: 'חציון', mode: 'שכיח', range: 'טווח' };
        var values = [], answer = 0, guess = 0, round = -1;
        var sub = null, chip = null, guessNode = null, forms = null, ok = null;
        function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function prepareValues(kind) {
          if (kind === 'mean') {
            var a = rnd(1, 8), b = rnd(1, 8), c = rnd(1, 8), d = rnd(1, 8);
            var e = (5 - ((a + b + c + d) % 5)) % 5;
            if (e === 0) e = 5;
            return [a, b, c, d, e];
          }
          if (kind === 'mode') {
            var mode = rnd(2, 7), other1 = rnd(1, 8), other2 = rnd(1, 8);
            while (other1 === mode) other1 = rnd(1, 8);
            while (other2 === mode || other2 === other1) other2 = rnd(1, 8);
            return window.NoamGame.shuffle([mode, mode, mode, other1, other2]);
          }
          if (kind === 'range') {
            var low = rnd(1, 5), high = rnd(low + 1, 8);
            return [low, high, rnd(low, high), rnd(low, high), rnd(low, high)];
          }
          return [rnd(1, 8), rnd(1, 8), rnd(1, 8), rnd(1, 8), rnd(1, 8)];
        }
        function calculate(kind, arr) {
          var sorted = arr.slice().sort(function (x, y) { return x - y; });
          if (kind === 'mean') return arr.reduce(function (sum, val) { return sum + val; }, 0) / arr.length;
          if (kind === 'median') return sorted[2];
          if (kind === 'range') return sorted[4] - sorted[0];
          var counts = {};
          arr.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
          return Number(Object.keys(counts).sort(function (x, y) { return counts[y] - counts[x] || Number(x) - Number(y); })[0]);
        }
        function expression(kind, arr, result) {
          var sorted = arr.slice().sort(function (x, y) { return x - y; });
          if (kind === 'mean') return arr.join(' + ') + ' = ' + arr.reduce(function (s, v) { return s + v; }, 0) + '; '
            + arr.reduce(function (s, v) { return s + v; }, 0) + ' ÷ 5 = ' + result;
          if (kind === 'median') return sorted.join(', ') + ' → האמצעי = ' + result;
          if (kind === 'range') return sorted[4] + ' − ' + sorted[0] + ' = ' + result;
          return arr.join(', ') + ' → השכיח = ' + result;
        }
        function redrawBonus() {
          var kind = kinds[round];
          sub.innerHTML = 'מדד לתרגיל: <b>' + labels[kind] + '</b>. הנתונים נבחרו בטווח ' + bdi('1–8') + '; חשב את חמשת הערכים והזן את התשובה.';
          chip.textContent = values.join(', ');
          guessNode.textContent = String(guess);
          guessNode.setAttribute('aria-valuenow', String(guess));
          guessNode.setAttribute('aria-valuetext', String(guess));
          forms.hidden = true; ok.hidden = true;
        }
        box.innerHTML = '<div class="bTitle">מכונת תרגול הנתונים</div>'
          + '<div class="bSub" data-bsub></div><div class="bChip" data-bchip dir="ltr"></div>'
          + '<div class="stepper"><div class="unit" dir="ltr">'
          + '<button type="button" data-bdelta="-1" aria-label="הפחת 1 מהתשובה" style="min-width:44px;min-height:44px">−</button>'
          + '<span class="var math" data-bguess role="slider" tabindex="0" aria-label="תשובה מספרית" aria-valuemin="0" aria-valuemax="40" aria-valuenow="0" style="min-width:48px">0</span>'
          + '<button type="button" data-bdelta="1" aria-label="הוסף 1 לתשובה" style="min-width:44px;min-height:44px">+</button></div></div>'
          + '<div class="bForms" data-bforms dir="ltr" hidden></div><div class="bOk" data-bok role="status" hidden aria-live="polite"></div>'
          + '<button type="button" class="bDice" data-bcheck style="min-height:44px">בדוק תשובה</button>'
          + '<button type="button" class="bDice" data-broll style="min-height:44px">🎲 תרגיל חדש</button>';
        sub = box.querySelector('[data-bsub]'); chip = box.querySelector('[data-bchip]');
        guessNode = box.querySelector('[data-bguess]'); forms = box.querySelector('[data-bforms]'); ok = box.querySelector('[data-bok]');
        box.querySelectorAll('[data-bdelta]').forEach(function (button) {
          button.addEventListener('click', function () {
            guess = clamp(guess + Number(button.getAttribute('data-bdelta')), 0, 40);
            guessNode.textContent = String(guess); guessNode.setAttribute('aria-valuenow', String(guess));
          });
        });
        guessNode.addEventListener('keydown', function (event) {
          var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
          if (!delta) return;
          event.preventDefault(); guess = clamp(guess + delta, 0, 40);
          guessNode.textContent = String(guess); guessNode.setAttribute('aria-valuenow', String(guess));
        });
        box.querySelector('[data-bcheck]').addEventListener('click', function () {
          ok.hidden = false;
          if (guess === answer) {
            ctx.sfx('correct'); ok.style.color = GOOD;
            ok.textContent = 'נכון! חישבת ' + labels[kinds[round]] + ' מתוך הנתונים.';
            forms.textContent = expression(kinds[round], values, answer); forms.hidden = false;
          } else {
            ctx.sfx('error'); ok.style.color = BAD;
            ok.textContent = 'נסה שוב: בדוק מה שואלים, ואז השתמש במדד המתאים.';
            forms.hidden = true;
          }
        });
        box.querySelector('[data-broll]').addEventListener('click', function () {
          round = (round + 1) % kinds.length;
          var kind = kinds[round]; values = prepareValues(kind);
          answer = calculate(kind, values); guess = 0;
          ctx.sfx('click'); redrawBonus();
        });
        round = 0; values = prepareValues(kinds[round]); answer = calculate(kinds[round], values); redrawBonus();
      }
    }
  });
}());
