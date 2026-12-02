/** טווח הנתונים: הגדול פחות הקטן, נתונים שליליים, נתון קיצוני ופיזור. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var WIDTH = 402;
  var MINUS = '−';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function neg(n) { return n < 0 ? MINUS + (-n) : String(n); }
  function par(n) { return n < 0 ? '(' + neg(n) + ')' : String(n); }
  function showNumber(v) { return neg(Math.round(v * 100) / 100); }
  function bdi(v) { return '<bdi class="math" dir="ltr">' + v + '</bdi>'; }
  function rangeText(hi, lo) { return neg(hi) + ' ' + MINUS + ' ' + par(lo) + ' = ' + neg(hi - lo); }
  function fraction(top, bottom) {
    return '<span style="display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.25;margin:0 5px;font-family:Secular One,sans-serif" dir="ltr">'
      + '<span style="padding:0 7px;border-bottom:2px solid currentColor">' + bdi(top) + '</span><span>' + bdi(bottom) + '</span></span>';
  }
  function mathSvg(id, x, y, text, colour, size) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" text-anchor="middle" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text) {
    return '<text x="' + x + '" y="' + y + '" font-family="Heebo, sans-serif" font-size="15" font-weight="700" text-anchor="middle" fill="' + PAL.ink + '">' + text + '</text>';
  }
  function px(v, lo, hi) { return 50 + 302 * (v - lo) / (hi - lo); }
  function axisRange(lo, hi, y, tickStep) {
    var out = '<line x1="50" y1="' + y + '" x2="352" y2="' + y + '" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (var tick = lo; tick <= hi; tick += tickStep) {
      var tickX = px(tick, lo, hi);
      out += '<line x1="' + tickX + '" y1="' + (y - 5) + '" x2="' + tickX + '" y2="' + (y + 5) + '" stroke="' + PAL.ink + '"/>' + mathSvg('', tickX, y + 24, neg(tick), PAL.ink, 12);
    }
    return out;
  }
  function sliderMarkup(id, label, lo, hi) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="0" style="cursor:grab">'
      + '<rect x="-30" y="-30" width="60" height="60" rx="10" fill="transparent"/>'
      + '<circle class="dotFace" r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>' + mathSvg(id + 'Value', 0, 27, '', PAL.dark, 15) + '</g>';
  }
  function stepperMarkup(prefix, label, title) {
    return '<div style="margin-top:8px;text-align:center"><b>' + title + '</b><div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="' + prefix + 'Minus" aria-label="הקטן את ' + label + '">−</button>'
      + '<bdi class="var math" dir="ltr" id="' + prefix + 'Value" style="min-width:40px" aria-live="polite">0</bdi>'
      + '<button type="button" id="' + prefix + 'Plus" aria-label="הגדל את ' + label + '">+</button></div></div></div>';
  }
  function ints(lo, hi) { var out = []; for (var i = lo; i <= hi; i++) out.push(i); return out; }
  /** מחבר סמן לגרירה, למקלדת ולכפתורים; allowed הוא מערך ערכים עולה. */
  function wireMarker(ctx, handle, allowed, getV, setV, lo, hi) {
    function stepBy(d) { setV(allowed[clamp(allowed.indexOf(getV()) + d, 0, allowed.length - 1)]); }
    handle.addEventListener('keydown', function (event) {
      if (event.key === 'Home') { event.preventDefault(); setV(allowed[0]); return; }
      if (event.key === 'End') { event.preventDefault(); setV(allowed[allowed.length - 1]); return; }
      var delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5 }[event.key];
      if (!delta) return;
      event.preventDefault(); stepBy(delta);
    });
    ctx.drag(handle, {
      move: function (x) {
        var raw = lo + (x - 50) * (hi - lo) / 302, best = allowed[0];
        allowed.forEach(function (v) { if (Math.abs(v - raw) < Math.abs(best - raw)) best = v; });
        setV(best);
      }
    });
    return stepBy;
  }
  function wireStepper(box, prefix, fn) {
    box.querySelector('#' + prefix + 'Minus').addEventListener('click', function () { fn(-1); });
    box.querySelector('#' + prefix + 'Plus').addEventListener('click', function () { fn(1); });
  }
  function chip(label, onClick, id) {
    var node = document.createElement('button');
    node.type = 'button'; node.id = id; node.innerHTML = label;
    node.style.cssText = 'min-height:44px;min-width:44px;padding:6px 10px;border:2px solid ' + PAL.main + ';border-radius:12px;color:' + PAL.dark + ';background:#fff;font:700 14px Heebo,sans-serif';
    node.addEventListener('click', onClick);
    return node;
  }
  function paintChips(list, active) {
    list.forEach(function (node, index) {
      node.setAttribute('aria-pressed', String(index === active)); node.style.background = index === active ? PAL.warmSoft : '#fff';
    });
  }
  function stripHtml(items) {
    return '<div class="sceneStrip" style="grid-template-columns:repeat(' + items.length + ',1fr)">' + items.map(function (it) { return '<div><b>' + it[0] + '</b><span class="math" dir="ltr" id="' + it[1] + '"></span></div>'; }).join('') + '</div>';
  }

  function extremesScene(ctx) {
    var data = [23, 8, 15, 31, 12], sorted = [8, 12, 15, 23, 31], lo = 15, hi = 15, ans = 0, solvedOnce = false;
    var drawing = hebSvg(201, 22, 'סמן את הנתון הקטן ואת הנתון הגדול') + axisRange(0, 35, 150, 5)
      + '<rect id="bar1" x="50" y="186" width="0" height="7" rx="3" fill="' + PAL.warm + '"/>'
      + '<line id="gl" stroke="' + PAL.line + '" stroke-dasharray="3 3"/><line id="gh" stroke="' + PAL.line + '" stroke-dasharray="3 3"/>';
    data.forEach(function (v) {
      var x = px(v, 0, 35);
      drawing += '<circle cx="' + x + '" cy="150" r="7" fill="' + PAL.dark + '"/>' + mathSvg('', x, 132, v, PAL.dark, 14);
    });
    drawing += sliderMarkup('loM', 'הסמן של הנתון הקטן; חיצים עוברים בין הנתונים', 0, 35) + sliderMarkup('hiM', 'הסמן של הנתון הגדול; חיצים עוברים בין הנתונים', 0, 35);
    ctx.draw(drawing);
    var box = ctx.extra(stripHtml([['קטן', 's1lo'], ['גדול', 's1hi'], ['הטווח', 's1rg']])
      + stepperMarkup('loS', 'הסמן של הנתון הקטן', 'הנתון הקטן (עובר לנתון הבא)') + stepperMarkup('hiS', 'הסמן של הנתון הגדול', 'הנתון הגדול (עובר לנתון הבא)')
      + stepperMarkup('ansS', 'הטווח שחישבת', 'הטווח שחישבת (חיצים ו־PageUp ו־PageDown משנים)'));
    ctx.register('rangeControls', box);
    function update(acted) {
      ctx.el('loM').setAttribute('transform', 'translate(' + px(lo, 0, 35) + ' 225)');
      ctx.el('hiM').setAttribute('transform', 'translate(' + px(hi, 0, 35) + ' 80)');
      ctx.el('loM').setAttribute('aria-valuenow', lo); ctx.el('hiM').setAttribute('aria-valuenow', hi);
      ctx.el('loMValue').textContent = String(lo); ctx.el('hiMValue').textContent = String(hi);
      var gl = ctx.el('gl'), gh = ctx.el('gh');
      gl.setAttribute('x1', px(lo, 0, 35)); gl.setAttribute('x2', px(lo, 0, 35)); gl.setAttribute('y1', 155); gl.setAttribute('y2', 213);
      gh.setAttribute('x1', px(hi, 0, 35)); gh.setAttribute('x2', px(hi, 0, 35)); gh.setAttribute('y1', 93); gh.setAttribute('y2', 145);
      var left = Math.min(lo, hi), bar = ctx.el('bar1');
      bar.setAttribute('x', px(left, 0, 35)); bar.setAttribute('width', Math.abs(px(hi, 0, 35) - px(lo, 0, 35)));
      box.querySelector('#s1lo').textContent = String(lo); box.querySelector('#s1hi').textContent = String(hi);
      box.querySelector('#s1rg').textContent = hi + ' ' + MINUS + ' ' + lo + ' = ' + (hi - lo);
      box.querySelector('#loSValue').textContent = String(lo); box.querySelector('#hiSValue').textContent = String(hi); box.querySelector('#ansSValue').textContent = String(ans);
      if (lo === 8 && hi === 31) {
        if (ans === 23) {
          ctx.note('נכון: הקצוות ' + m('8') + ' ו־' + m('31') + ', והטווח ' + m('31 − 8 = 23') + '.', 'good');
          if (acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
        } else if (ans === 31 || ans === 8) { ctx.note('הטווח אינו אחד הקצוות עצמו. זה המרחק ביניהם: ' + m('31 − 8') + '.'); }
        else if (ans < 0) { ctx.note('טווח הוא מרחק ולכן אינו שלילי. מחסרים את הקטן מהגדול: ' + m('31 − 8') + '.'); }
        else { ctx.note('שני הקצוות נכונים. עכשיו הזן בכפתורי ' + m('+') + ' ו־' + m('−') + ' את ' + m('31 − 8') + '.'); }
      } else if (hi < lo) { ctx.note('הסמן העליון צריך להיות הנתון הגדול, והתחתון הקטן. כרגע הם הפוכים.'); }
      else if (lo !== 8) { ctx.note('יש על הציר נתון קטן יותר מ־' + m(String(lo)) + '. עבור על כל חמש הנקודות, לא רק על הראשונות.'); }
      else { ctx.note('יש על הציר נתון גדול יותר מ־' + m(String(hi)) + '. חפש את הקצה הימני ביותר.'); }
    }
    function setLo(v) { lo = v; ctx.sfx('tick'); update(true); }
    function setHi(v) { hi = v; ctx.sfx('tick'); update(true); }
    var stepLo = wireMarker(ctx, ctx.el('loM'), sorted, function () { return lo; }, setLo, 0, 35);
    var stepHi = wireMarker(ctx, ctx.el('hiM'), sorted, function () { return hi; }, setHi, 0, 35);
    wireStepper(box, 'loS', stepLo); wireStepper(box, 'hiS', stepHi);
    wireStepper(box, 'ansS', function (d) { ans = clamp(ans + d, 0, 40); ctx.sfx('tick'); update(true); });
    box.addEventListener('keydown', function (event) {
      if (event.target.id !== 'ansSMinus' && event.target.id !== 'ansSPlus') return;
      var d = { PageUp: 5, PageDown: -5, ArrowUp: 1, ArrowDown: -1 }[event.key];
      if (d) { event.preventDefault(); ans = clamp(ans + d, 0, 40); update(true); }
    });
    ctx.button('התחל מחדש', function () { lo = 15; hi = 15; ans = 0; update(false); }, { id: 'resetExtremes', ghost: true });
    update(false);
  }

  function negativeScene(ctx) {
    var lists = [[-6, 15, 2], [-12, -5, -8, -1]], cur = 0, lo = 0, hi = 0, doneList = [false, false], solvedOnce = false, tabs = [];
    var allowed = ints(-12, 20);
    ctx.draw(hebSvg(201, 22, 'הזז את שני קצות הסרגל אל הנתונים') + axisRange(-12, 20, 150, 4)
      + '<g id="dots2"></g><rect id="bar2" x="50" y="188" width="0" height="7" rx="3" fill="' + PAL.warm + '"/>'
      + '<line id="gl2" stroke="' + PAL.line + '" stroke-dasharray="3 3"/><line id="gh2" stroke="' + PAL.line + '" stroke-dasharray="3 3"/>'
      + sliderMarkup('lo2', 'הקצה השמאלי של הסרגל; חיצים מזיזים באחד', -12, 20) + sliderMarkup('hi2', 'הקצה הימני של הסרגל; חיצים מזיזים באחד', -12, 20));
    var box = ctx.extra('<div id="listTabs" style="display:flex;justify-content:center;gap:8px;margin-bottom:8px"></div>'
      + stripHtml([['קצה שמאלי', 's2lo'], ['קצה ימני', 's2hi']]) + '<div class="sceneStrip" style="margin-top:8px"><b>המרחק בין הקצוות</b><span class="math" dir="ltr" id="s2rg"></span></div>'
      + stepperMarkup('lo2S', 'הקצה השמאלי', 'הקצה השמאלי') + stepperMarkup('hi2S', 'הקצה הימני', 'הקצה הימני'));
    ctx.register('rulerControls', box);
    var tabsBox = box.querySelector('#listTabs');
    ['רשימה א', 'רשימה ב'].forEach(function (label, index) {
      var tab = chip(label, function () { cur = index; lo = 0; hi = 0; update(false); }, 'listTab' + index);
      tabsBox.appendChild(tab); tabs.push(tab);
    });
    function update(acted) {
      var data = lists[cur], mn = Math.min.apply(null, data), mx = Math.max.apply(null, data), dots = '';
      data.forEach(function (v) { var x = px(v, -12, 20); dots += '<circle cx="' + x + '" cy="150" r="7" fill="' + PAL.dark + '"/>' + mathSvg('', x, 132, neg(v), PAL.dark, 13); });
      ctx.el('dots2').innerHTML = dots;
      ctx.el('lo2').setAttribute('transform', 'translate(' + px(lo, -12, 20) + ' 225)'); ctx.el('hi2').setAttribute('transform', 'translate(' + px(hi, -12, 20) + ' 80)');
      ctx.el('lo2').setAttribute('aria-valuenow', lo); ctx.el('hi2').setAttribute('aria-valuenow', hi);
      ctx.el('lo2Value').textContent = neg(lo); ctx.el('hi2Value').textContent = neg(hi);
      var gl = ctx.el('gl2'), gh = ctx.el('gh2');
      gl.setAttribute('x1', px(lo, -12, 20)); gl.setAttribute('x2', px(lo, -12, 20)); gl.setAttribute('y1', 155); gl.setAttribute('y2', 213);
      gh.setAttribute('x1', px(hi, -12, 20)); gh.setAttribute('x2', px(hi, -12, 20)); gh.setAttribute('y1', 93); gh.setAttribute('y2', 145);
      ctx.el('bar2').setAttribute('x', px(Math.min(lo, hi), -12, 20)); ctx.el('bar2').setAttribute('width', Math.abs(px(hi, -12, 20) - px(lo, -12, 20)));
      box.querySelector('#s2lo').textContent = neg(lo); box.querySelector('#s2hi').textContent = neg(hi); box.querySelector('#s2rg').textContent = rangeText(hi, lo);
      box.querySelector('#lo2SValue').textContent = neg(lo); box.querySelector('#hi2SValue').textContent = neg(hi);
      tabs.forEach(function (t, i) { t.innerHTML = 'רשימה ' + (i ? 'ב' : 'א') + (doneList[i] ? ' ✓' : ''); });
      paintChips(tabs, cur);
      if (lo === mn && hi === mx) {
        ctx.note('נכון: ' + m(rangeText(hi, lo)) + '. מחסרים מספר שלילי, ולכן המרחק מ־' + m(neg(lo)) + ' עד ' + m(neg(hi)) + ' הוא ' + m(String(hi - lo)) + ' יחידות.', 'good');
        if (acted) { doneList[cur] = true; tabs[cur].innerHTML = 'רשימה ' + (cur ? 'ב' : 'א') + ' ✓'; }
        if (doneList[0] && doneList[1] && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
        else if (acted && !(doneList[0] && doneList[1])) { ctx.note('פתרת את הרשימה הזאת: ' + m(rangeText(hi, lo)) + '. עבור לרשימה השנייה בכפתור למעלה.', 'good'); }
      } else if (hi < lo) { ctx.note('הקצה הימני צריך להיות גדול מהשמאלי. כרגע הסרגל הפוך, והמרחק יוצא שלילי.'); }
      else if (lo === 0 && hi === 0) { ctx.note('הנתונים ברשימה: ' + data.map(function (v) { return m(neg(v)); }).join(', ') + '. הזז את הקצוות אל הנתון הקטן ואל הגדול.'); }
      else if (data.indexOf(lo) < 0 || data.indexOf(hi) < 0) { ctx.note('קצה הסרגל צריך לעמוד על נתון. אחד הקצוות עומד על מקום ריק.'); }
      else if (lo !== mn) { ctx.note('יש נתון קטן יותר משמאל לקצה השמאלי. הנתון הקטן ביותר הוא הקצה.'); }
      else { ctx.note('יש נתון גדול יותר מימין לקצה הימני. הנתון הגדול ביותר הוא הקצה.'); }
    }
    function setLo(v) { lo = v; ctx.sfx('tick'); update(true); }
    function setHi(v) { hi = v; ctx.sfx('tick'); update(true); }
    var stepLo = wireMarker(ctx, ctx.el('lo2'), allowed, function () { return lo; }, setLo, -12, 20);
    var stepHi = wireMarker(ctx, ctx.el('hi2'), allowed, function () { return hi; }, setHi, -12, 20);
    wireStepper(box, 'lo2S', stepLo); wireStepper(box, 'hi2S', stepHi);
    ctx.button('התחל מחדש', function () { lo = 0; hi = 0; update(false); }, { id: 'resetRuler', ghost: true });
    update(false);
  }

  function extremeScene(ctx) {
    var base = [12, 13, 14, 15, 16], v = 14, task = 0, done = [false, false, false], solvedOnce = false, tabs = [];
    var texts = ['הוסף נתון שאינו משנה את הטווח.', 'הוסף נתון שהופך את הטווח ל־' + m('8') + '.', 'הוסף את הנתון ' + m('40') + '.'];
    var drawing = hebSvg(201, 22, 'נתונים 12 עד 16 והנתון החדש שלך') + axisRange(0, 45, 150, 5)
      + '<rect id="bar3" x="50" y="188" width="0" height="7" rx="3" fill="' + PAL.warm + '"/><line id="gl3" stroke="' + PAL.line + '" stroke-dasharray="3 3"/>';
    base.forEach(function (b) { drawing += '<circle cx="' + px(b, 0, 45) + '" cy="150" r="4" fill="' + PAL.dark + '"/>'; });
    drawing += mathSvg('', px(12, 0, 45), 132, '12', PAL.dark, 13) + mathSvg('', px(16, 0, 45), 132, '16', PAL.dark, 13)
      + '<circle id="newDot" r="6" fill="' + PAL.warm + '" stroke="' + PAL.ink + '" stroke-width="2"/>' + sliderMarkup('newM', 'הנתון החדש; חיצים משנים באחד ומקשי עמוד בחמש', 0, 45);
    ctx.draw(drawing);
    var box = ctx.extra('<div id="taskTabs" style="display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:8px"></div><div class="sceneStrip" id="taskText"></div>'
      + stripHtml([['הגדול', 's3hi'], ['הקטן', 's3lo']]) + '<div class="sceneStrip" style="margin-top:8px"><b>הטווח עם הנתון החדש</b><span class="math" dir="ltr" id="s3rg"></span></div>'
      + stepperMarkup('newS', 'הנתון החדש', 'הנתון החדש'));
    ctx.register('addControls', box);
    var tabsBox = box.querySelector('#taskTabs');
    ['משימה א', 'משימה ב', 'משימה ג'].forEach(function (label, index) {
      var tab = chip(label, function () { task = index; update(false); }, 'taskTab' + index); tabsBox.appendChild(tab); tabs.push(tab);
    });
    function update(acted) {
      var mx = Math.max(16, v), mn = Math.min(12, v), range = mx - mn, x = px(v, 0, 45);
      ctx.el('newM').setAttribute('transform', 'translate(' + x + ' 225)'); ctx.el('newM').setAttribute('aria-valuenow', v); ctx.el('newMValue').textContent = String(v);
      ctx.el('newDot').setAttribute('cx', x); ctx.el('newDot').setAttribute('cy', 150);
      var gl = ctx.el('gl3'); gl.setAttribute('x1', x); gl.setAttribute('x2', x); gl.setAttribute('y1', 156); gl.setAttribute('y2', 213);
      ctx.el('bar3').setAttribute('x', px(mn, 0, 45)); ctx.el('bar3').setAttribute('width', px(mx, 0, 45) - px(mn, 0, 45));
      box.querySelector('#s3hi').textContent = String(mx); box.querySelector('#s3lo').textContent = String(mn);
      box.querySelector('#s3rg').textContent = mx + ' ' + MINUS + ' ' + mn + ' = ' + range;
      box.querySelector('#newSValue').textContent = String(v);
      box.querySelector('#taskText').innerHTML = '<b>' + 'המשימה' + '</b><span>' + texts[task] + '</span>';
      var ok = (task === 0 && range === 4) || (task === 1 && range === 8) || (task === 2 && v === 40);
      if (ok && acted) done[task] = true;
      tabs.forEach(function (t, i) { t.innerHTML = 'משימה ' + ['א', 'ב', 'ג'][i] + (done[i] ? ' ✓' : ''); });
      paintChips(tabs, task);
      if (ok) {
        ctx.note(task === 0 ? 'נכון: ' + m(String(v)) + ' נמצא בתוך הטווח, ולכן הטווח נשאר ' + m('16 − 12 = 4') + '.'
          : task === 1 ? 'נכון: הטווח הופך ל־' + m(mx + ' − ' + mn + ' = 8') + '.' : 'נכון: ' + m('40 − 12 = 28') + '. ערך קיצוני אחד מנפח את הטווח.', 'good');
      } else if (v > 16) { ctx.note('הנתון ' + m(String(v)) + ' הוא הגדול החדש, ולכן הטווח ' + m(v + ' − 12 = ' + range) + '. נתון מחוץ לטווח מגדיל אותו.'); }
      else if (v < 12) { ctx.note('הנתון ' + m(String(v)) + ' הוא הקטן החדש, ולכן הטווח ' + m('16 − ' + v + ' = ' + range) + '. נתון מחוץ לטווח מגדיל אותו.'); }
      else { ctx.note('הנתון ' + m(String(v)) + ' בין ' + m('12') + ' ל־' + m('16') + '. הקצוות לא השתנו, ולכן הטווח נשאר ' + m('4') + '.'); }
      if (done[0] && done[1] && done[2] && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
    }
    function setV(nv) { v = nv; ctx.sfx('tick'); update(true); }
    var stepNew = wireMarker(ctx, ctx.el('newM'), ints(0, 45), function () { return v; }, setV, 0, 45);
    wireStepper(box, 'newS', stepNew);
    ctx.button('התחל מחדש', function () { v = 14; task = 0; update(false); }, { id: 'resetAdd', ghost: true });
    update(false);
  }

  function spreadScene(ctx) {
    var dataA = [48, 50, 52, 49, 51], dataB = [30, 70, 50, 45, 55], chosen = 0, pick = -1, solvedOnce = false, chips = [], picks = [];
    var drawing = hebSvg(201, 23, 'קבוצה א — קבועה') + axisRange(25, 75, 130, 5);
    dataA.slice().sort(function (a, b) { return a - b; }).forEach(function (v, i) {
      drawing += '<circle cx="' + px(v, 25, 75) + '" cy="' + (112 - (i % 2) * 18) + '" r="5" fill="' + PAL.dark + '" stroke="#fff" stroke-width="1"/>';
    });
    drawing += hebSvg(201, 184, 'קבוצה ב — אתה משנה') + axisRange(25, 75, 531, 5);
    dataB.forEach(function (_, i) { drawing += sliderMarkup('stu' + i, 'הנתון של תלמיד ' + (i + 1) + '; חיצים משנים באחד', 25, 75); });
    ctx.draw(drawing);
    var box = ctx.extra('<div class="sceneStrip"><b>קבוצה א: ממוצע</b><div dir="ltr">' + fraction('250', '5') + bdi('= 50') + '</div><b>קבוצה א: טווח</b><span class="math" dir="ltr">52 ' + MINUS + ' 48 = 4</span></div>'
      + '<div class="sceneStrip" style="margin-top:8px"><b>קבוצה ב: ממוצע</b><div id="s4mean" dir="ltr"></div><b>קבוצה ב: טווח</b><span class="math" dir="ltr" id="s4range"></span></div>'
      + '<div style="text-align:center;margin-top:8px"><b>איזו קבוצה מפוזרת יותר?</b></div><div id="pickBox" style="display:flex;justify-content:center;gap:8px;margin-top:6px"></div>'
      + '<div id="stuChips" style="display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:10px"></div>' + stepperMarkup('s4S', 'הנתון של התלמיד הנבחר', 'הנתון של התלמיד הנבחר'));
    ctx.register('spreadControls', box);
    ['קבוצה א', 'קבוצה ב'].forEach(function (label, index) {
      var node = chip(label, function () { pick = index; paint(false); }, 'pickGroup' + index);
      box.querySelector('#pickBox').appendChild(node); picks.push(node);
    });
    function paint(acted) {
      var lanes = [], pos = [];
      dataB.map(function (v, index) { return { v: v, index: index }; }).sort(function (a, b) { return a.v - b.v; }).forEach(function (it) {
        var lane = 0; while (lanes[lane] !== undefined && it.v - lanes[lane] < 4.5) lane++;
        lanes[lane] = it.v; pos[it.index] = 492 - lane * 60;
      });
      dataB.forEach(function (v, i) {
        var node = ctx.el('stu' + i);
        node.setAttribute('transform', 'translate(' + px(v, 25, 75) + ' ' + pos[i] + ')'); node.setAttribute('aria-valuenow', v);
        node.setAttribute('aria-valuetext', 'תלמיד ' + m(String(i + 1)) + ', ערך ' + m(String(v)));
        node.querySelector('.dotFace').setAttribute('fill', i === chosen ? '#a34b0a' : PAL.main);
        ctx.el('stu' + i + 'Value').textContent = String(v); chips[i].setAttribute('aria-pressed', String(i === chosen)); chips[i].style.background = i === chosen ? PAL.warmSoft : '#fff';
      });
      paintChips(picks, pick);
      var sum = dataB.reduce(function (a, b) { return a + b; }, 0), mx = Math.max.apply(null, dataB), mn = Math.min.apply(null, dataB), range = mx - mn;
      box.querySelector('#s4mean').innerHTML = fraction(sum, 5) + bdi('= ' + showNumber(sum / 5));
      box.querySelector('#s4range').textContent = mx + ' ' + MINUS + ' ' + mn + ' = ' + range;
      box.querySelector('#s4SValue').textContent = String(dataB[chosen]);
      if (pick === 0) { ctx.note('בקבוצה א הטווח ' + m('4') + ' ובקבוצה ב ' + m('40') + ' בהתחלה. ככל שהטווח גדול יותר, הנתונים מפוזרים יותר, ולכן א אינה המפוזרת. בחר שוב.'); }
      else if (pick < 0 && !acted) { ctx.note('לשתי הקבוצות ממוצע ' + m('50') + '. השווה את הטווחים ובחר איזו קבוצה מפוזרת יותר.'); }
      else if (sum === 250 && range === 10 && pick === 1) {
        ctx.note('מצוין: הממוצע נשאר ' + m('50') + ' והטווח ' + m('10') + '. אותו ממוצע לא אומר אותו פיזור.', 'good');
        if (acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (sum === 250 && range === 10) { ctx.note('הממוצע והטווח מתאימים. עכשיו בחר בכפתור איזו קבוצה מפוזרת יותר בהתחלה.'); }
      else if (range === 10) { ctx.note('הטווח כבר ' + m('10') + ', אבל הממוצע ' + m(showNumber(sum / 5)) + '. הסכום חייב להישאר ' + m('250') + '.'); }
      else if (sum === 250) { ctx.note('הממוצע ' + m('50') + ' נשמר, אבל הטווח ' + m(String(range)) + '. מקרב את הנתונים הרחוקים זה לזה עד שהטווח ' + m('10') + '.'); }
      else { ctx.note('בדוק שני תנאים: סכום ' + m('250') + ' שומר על ממוצע ' + m('50') + ', והגדול פחות הקטן נותן ' + m('10') + '.'); }
    }
    function setStudent(i, v) { chosen = i; dataB[i] = v; ctx.sfx('tick'); paint(true); }
    var steppers = [];
    dataB.forEach(function (_, i) {
      var c = chip('תלמיד ' + m(String(i + 1)), function () { chosen = i; paint(false); }, 'stuChip' + i);
      box.querySelector('#stuChips').appendChild(c); chips.push(c);
      steppers.push(wireMarker(ctx, ctx.el('stu' + i), ints(25, 75), function () { return dataB[i]; }, function (v) { setStudent(i, v); }, 25, 75));
    });
    wireStepper(box, 's4S', function (d) { steppers[chosen](d); });
    ctx.button('התחל מחדש', function () { dataB = [30, 70, 50, 45, 55]; chosen = 0; pick = -1; paint(false); }, { id: 'resetSpread', ghost: true });
    paint(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'טווח הנתונים', sub: 'מודדים כמה רחוק הנתון הגדול מהקטן, וכך מתארים פיזור.',
      tip: 'שלום, אני אליהו. הטווח הוא כמה רחוק הנתון הגדול מהקטן. בכל שלב אפשר לפעול בגרירה, בכפתורי המסך או במקלדת.',
      emoji: '📏', eq: m('15 − (−6) = 21'), note: 'בטמפרטורות ' + m('−6, 15, 2') + ' הגדול הוא ' + m('15') + ' והקטן ' + m('−6') + ', ולכן הטווח ' + m('21') + '.',
      cue: 'מוכן למדוד פיזור?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מוצאים את הקצוות', sub: 'העבר את הסמנים אל הנתון הקטן והגדול בגרירה, בכפתורי ' + m('+') + ' ו־' + m('−') + ', או בחיצים במקלדת. אחר כך חשב את הטווח.',
      tip: 'הטווח הוא הנתון הגדול פחות הנתון הקטן, לא משנה באיזה סדר הנתונים כתובים.',
      aspect: [WIDTH, 275], alt: 'ציר מספרים מאפס עד שלושים וחמש עם חמש נקודות: שמונה, שתים עשרה, חמש עשרה, עשרים ושלוש ושלושים ואחת, ושני סמנים שמזיזים אל הקצוות',
      cue: 'סמן את הקצוות וחשב את הטווח', cueDone: 'מצאת קצוות וטווח. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rangeControls', text: 'חפש קודם את הנתון הקטן ביותר ואת הגדול ביותר, ואז חסר.' }, setup: extremesScene
    },
    {
      mode: 'quiz', tA: 'טווח של חמישה נתונים', sub: 'מהו הטווח של ' + m('23, 8, 15, 31, 12') + '?',
      tip: 'מצא את הקצוות ולא את הנתונים הראשון והאחרון ברשימה.', btn: 'המשך ←', win: 'נכון. הגדול פחות הקטן.', wrongSay: 'חפש קודם את שני הקצוות, ואז חסר את הקטן מהגדול.',
      opts: [
        { t: m('31'), f: 'זה הנתון הגדול ביותר בלבד. הטווח הוא מרחק בין שני הקצוות, לא הקצה עצמו.' },
        { t: m('23'), c: true, f: 'נכון: הגדול ' + m('31') + ', הקטן ' + m('8') + ', והטווח ' + m('31 − 8 = 23') + '.' },
        { t: m('11'), f: 'חישבת ' + m('23 − 12') + ', ראשון פחות אחרון בלי למיין. הטווח הוא גדול פחות קטן, בכל סדר כתיבה.' },
        { t: m('19'), f: 'חישבת ' + m('31 − 12') + ', אבל ' + m('12') + ' אינו הנתון הקטן ביותר. יש נתון קטן ממנו.' }
      ], hints: ['הטווח תלוי בשני נתונים בלבד.', 'מצא את הקטן ביותר ואת הגדול ביותר ברשימה.', 'הגדול ' + m('31') + ' והקטן ' + m('8') + '. חשב ' + m('31 − 8') + '.']
    },
    {
      mode: 'scene', tA: 'נתונים שליליים', sub: 'הזז את קצות הסרגל אל הנתון הקטן והגדול בגרירה, בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים. פתור את שתי הרשימות.',
      tip: 'כשהנתון הקטן שלילי מחסרים מספר שלילי: ' + m('15 − (−6) = 15 + 6') + '. ספור את היחידות על הציר.',
      aspect: [WIDTH, 275], alt: 'ציר טמפרטורות ממינוס שתים עשרה עד עשרים, נקודות של רשימה אחת בכל פעם, ושני קצוות סרגל שמזיזים אל הנתון הקטן והגדול',
      cue: 'פתור את שתי הרשימות עם הסרגל', cueDone: 'שתי הרשימות נפתרו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rulerControls', text: 'עבור בין הרשימות בכפתורים, והצב כל קצה על הנתון הנכון.' }, setup: negativeScene
    },
    {
      mode: 'quiz', tA: 'טווח עם נתון שלילי', sub: 'מהו הטווח של ' + m('−6, 15, 2') + '?',
      tip: 'הנתון הקטן הוא ' + m('−6') + '. הטווח הוא המרחק על הציר מ־' + m('−6') + ' עד ' + m('15') + '.', btn: 'המשך ←', win: 'נכון. חיסור של שלילי הוא חיבור.', wrongSay: 'שים לב לסימן של הנתון הקטן, והטווח אינו שלילי.',
      opts: [
        { t: m('9'), f: 'חישבת ' + m('15 − 6') + ' ושכחת שהנתון הקטן הוא ' + m('−6') + '. מחסרים מספר שלילי: ' + m('15 + 6 = 21') + '.' },
        { t: m('8'), f: 'חישבת ' + m('2 − (−6)') + ', אבל ' + m('2') + ' אינו הקצה הגדול. הגדול הוא ' + m('15') + '.' },
        { t: m('21'), c: true, f: 'נכון: ' + m('15 − (−6) = 15 + 6 = 21') + '.' },
        { t: m('−21'), f: 'טווח הוא מרחק ולכן אינו שלילי. מחסרים את הקטן מהגדול: ' + m('15 − (−6)') + '.' }
      ], hints: ['מצא את הקצה הקטן והגדול, והקטן שלילי.', 'כתוב ' + m('15 − (−6)') + '. מחסרים שלילי כמו שמחברים.', 'חשב ' + m('15 + 6') + '.']
    },
    {
      mode: 'quiz', tA: 'שליליים בלבד', sub: 'מהו הטווח של ' + m('−12, −5, −8, −1') + '?',
      tip: 'הגדול ביותר כאן הוא הקרוב ביותר לאפס.', btn: 'המשך ←', win: 'נכון. גם כשכולם שליליים, הגדול פחות הקטן.', wrongSay: 'בנתונים שליליים הגדול הוא הקרוב לאפס, והטווח אינו שלילי.',
      opts: [
        { t: m('13'), f: 'חיברת ' + m('12 + 1') + '. הטווח הוא מרחק, לכן מחסרים: ' + m('−1 − (−12)') + '.' },
        { t: m('−11'), f: 'חישבת קטן פחות גדול. הטווח הוא גדול פחות קטן, ולכן ' + m('−1 − (−12) = 11') + '.' },
        { t: m('12'), f: 'לקחת את הערך המוחלט של הנתון הקטן בלבד. הטווח הוא מרחק בין שני הקצוות, ' + m('−12') + ' ו־' + m('−1') + '.' },
        { t: m('11'), c: true, f: 'נכון: ' + m('−1 − (−12) = −1 + 12 = 11') + '.' }
      ], hints: ['איזה נתון קרוב יותר לאפס? זה הגדול.', 'כתוב ' + m('−1 − (−12)') + '.', 'חשב ' + m('−1 + 12') + '.']
    },
    {
      mode: 'scene', tA: 'נתון קיצוני והוספת נתון', sub: 'הוסף נתון חדש לנתונים ' + m('12, 13, 14, 15, 16') + ' בגרירה, בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים. בחר משימה בכפתורים.',
      tip: 'נתון בתוך הטווח אינו משנה אותו. נתון מחוץ לטווח הופך לקצה החדש.',
      aspect: [WIDTH, 275], alt: 'ציר מאפס עד ארבעים וחמש עם חמש נקודות צפופות מתשע עשרה עד שש עשרה ועוד נקודה חדשה שאפשר להזיז',
      cue: 'השלם את שלוש המשימות', cueDone: 'שלוש המשימות הושלמו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'addControls', text: 'בחר משימה, ואז הזז את הנתון החדש וקרא את הטווח.' }, setup: extremeScene
    },
    {
      mode: 'scene', tA: 'אותו ממוצע, פיזור שונה', sub: 'השווה פיזור, ואז שנה את קבוצה ב בגרירה, בכפתורים או בחיצים כך שהטווח ' + m('10') + ' והממוצע ' + m('50') + '. הכפתורים בוחרים תלמיד ואז משנים את הנתון.',
      tip: 'הממוצע מתאר מרכז והטווח מתאר פיזור. אותו ממוצע לא אומר אותו פיזור.',
      aspect: [WIDTH, 562], alt: 'שתי קבוצות של חמש נקודות על צירים מחמש ועשרים עד שבעים וחמש; קבוצה א צפופה וקבועה, וקבוצה ב מפוזרת וניתנת לשינוי',
      cue: 'שמור ממוצע ' + m('50') + ' והקטן את הטווח', cueDone: 'ממוצע ' + m('50') + ' וטווח ' + m('10') + '. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'spreadControls', text: 'כשמקרבים נתון אחד למרכז, הרחק נתון אחר מהמרכז באותה כמות כדי לשמור על הסכום.' }, setup: spreadScene
    },
    {
      mode: 'quiz', tA: 'מי מפוזרת יותר?', sub: 'לשתי קבוצות ממוצע ' + m('50') + '. הטווח של קבוצה א הוא ' + m('4') + ' והטווח של קבוצה ב הוא ' + m('40') + '. מה נכון?',
      tip: 'ממוצע מתאר מרכז. השווה את הטווחים כדי להשוות פיזור.', btn: 'לסיכום ←', win: 'נכון. טווח גדול יותר פירושו פיזור גדול יותר.', wrongSay: 'הממוצע והטווח מתארים דברים שונים.',
      opts: [
        { t: 'הפיזור זהה כי הממוצע זהה', f: 'הממוצע מתאר מרכז, הטווח מתאר פיזור. הטווחים שונים, ולכן הפיזור שונה.' },
        { t: 'קבוצה א מפוזרת יותר כי כל נתוניה קרובים לממוצע', f: 'זה הפוך: נתונים קרובים זה לזה נותנים טווח קטן, כלומר פחות פיזור.' },
        { t: 'קבוצה ב מפוזרת יותר', c: true, f: 'נכון: הטווח שלה ' + m('40') + ' גדול מ־' + m('4') + ', אף שהממוצע זהה.' },
        { t: 'אי אפשר לדעת כי הטווח אינו מתאר פיזור', f: 'הטווח כן מתאר פיזור: זה המרחק בין הנתון הקטן לגדול. ' + m('40') + ' מול ' + m('4') + ' מראה הבדל גדול.' }
      ], hints: ['הממוצע הוא מרכז. מה מתאר פיזור?', 'השווה ' + m('4') + ' מול ' + m('40') + '.', 'טווח גדול יותר, פיזור גדול יותר.']
    },
    {
      mode: 'finish', tA: 'סיימת: טווח הנתונים', sub: 'הטווח הוא גדול פחות קטן, נתון קיצוני מגדיל אותו, והוא מתאר פיזור.',
      tip: 'כל הכבוד. לפני שמשווים קבוצות, הסתכל גם על המרכז וגם על הפיזור.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הטווח תלוי בשני נתונים בלבד, הגדול והקטן. נתון קיצוני אחד מגדיל אותו, והוספת נתון בתוך הטווח לא משנה אותו. ממוצע זהה לא אומר פיזור זהה.',
      formula: 'טווח = הנתון הגדול ביותר פחות הנתון הקטן ביותר. עם שליליים: 15 − (−6) = 21.',
      setup: function (ctx) { ctx.el('finalEq').style.whiteSpace = 'normal'; }
    }
  ];

  window.NoamGame.boot({
    slug: 'data-range-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב טווח', math: '31 − 8 = 23' },
      { step: 4, name: 'טווח עם נתון שלילי', math: '15 − (−6) = 21' },
      { step: 5, name: 'טווח בנתונים שליליים', math: '−1 − (−12) = 11' },
      { step: 8, name: 'השוואת פיזור לפי טווח', math: '40 > 4' }
    ],
    bonus: {
      label: 'מכונת הטווח', closeLabel: 'סגור את המכונה', hint: 'קבל נתונים חדשים ותרגל טווח, נתון חסר והוספת נתון.',
      setup: function (box, ctx) {
        var data = [], kind = 0, answer = 0, guess = 0, minV = 0, rangeV = 0, added = 0;
        box.innerHTML = '<div class="bTitle">מכונת הטווח</div><div class="bSub" data-q></div>'
          + '<div class="bChip" data-d dir="ltr" style="font-size:18px;max-width:100%;white-space:normal"></div>'
          + '<div data-num>' + stepperMarkup('bg', 'התשובה', 'התשובה שלך') + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button></div>'
          + '<div data-yn style="display:none;gap:8px;justify-content:center"><button type="button" class="bDice" data-yes style="min-height:44px;min-width:44px">הטווח השתנה</button><button type="button" class="bDice" data-no style="min-height:44px;min-width:44px">הטווח לא השתנה</button></div>'
          + '<div class="bOk" data-note hidden role="status"></div><button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">תרגיל חדש ↻</button>';
        function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function spread() { return Math.max.apply(null, data) - Math.min.apply(null, data); }
        function show(text, good) { var n = box.querySelector('[data-note]'); n.hidden = false; n.style.color = good ? PAL.good : '#b91c1c'; n.innerHTML = text; }
        function roll() {
          kind = rnd(0, 2); guess = 0; data = []; var count = rnd(4, 6);
          while (data.length < count) { var v = rnd(-10, 20); if (data.indexOf(v) < 0) data.push(v); }
          var q = box.querySelector('[data-q]'), d = box.querySelector('[data-d]');
          box.querySelector('[data-note]').hidden = true;
          box.querySelector('[data-num]').hidden = kind === 2; box.querySelector('[data-yn]').style.display = kind === 2 ? 'flex' : 'none';
          if (kind === 0) { answer = spread(); q.innerHTML = 'מה הטווח של הנתונים?'; d.textContent = data.map(neg).join(', '); }
          else if (kind === 1) {
            minV = rnd(-8, 10); rangeV = rnd(5, 20); answer = minV + rangeV;
            q.innerHTML = 'הטווח הוא ' + bdi(neg(rangeV)) + ' והנתון הקטן הוא ' + bdi(neg(minV)) + '. מה הנתון הגדול?'; d.textContent = 'גדול = ' + neg(minV) + ' + ' + neg(rangeV) + ' = ?';
          } else {
            var lo = Math.min.apply(null, data), hi = Math.max.apply(null, data);
            added = Math.random() < 0.5 ? rnd(lo, hi) : (Math.random() < 0.5 ? hi + rnd(1, 12) : lo - rnd(1, 12));
            answer = added < lo || added > hi ? 1 : 0;
            q.innerHTML = 'מוסיפים לנתונים את ' + bdi(neg(added)) + '. האם הטווח משתנה?'; d.textContent = data.map(neg).join(', ');
          }
          box.querySelector('#bgValue').textContent = '0';
        }
        function check() {
          if (guess === answer) {
            show(kind === 0 ? 'נכון! ' + bdi(rangeText(Math.max.apply(null, data), Math.min.apply(null, data))) : 'נכון! ' + bdi(neg(minV) + ' + ' + neg(rangeV) + ' = ' + neg(answer)), true); ctx.sfx('correct'); return;
          }
          ctx.sfx('error');
          if (kind === 0) {
            var mx = Math.max.apply(null, data), mn = Math.min.apply(null, data);
            show(guess === mx ? 'הטווח הוא מרחק בין שני הקצוות, לא הקצה הגדול עצמו.' : guess === data[0] - data[data.length - 1] ? 'הטווח הוא גדול פחות קטן בכל סדר כתיבה. מצא קודם את הקצוות.'
              : guess === -answer ? 'טווח הוא מרחק ולכן אינו שלילי: הגדול פחות הקטן.' : guess === mx - Math.abs(mn) && mn < 0 ? 'הנתון הקטן הוא ' + bdi(neg(mn)) + '. מחסרים מספר שלילי, כלומר מחברים: ' + bdi(rangeText(mx, mn)) + '.'
              : 'חסר את הקטן מהגדול: ' + bdi(neg(mx)) + ' ' + MINUS + ' ' + bdi(par(mn)) + '.');
          } else {
            show(guess === rangeV ? 'זה הטווח עצמו. הנתון הגדול הוא הקטן ועוד הטווח.' : guess === minV - rangeV ? 'חיסרת את הטווח מהקטן. הגדול הוא הקטן ועוד הטווח.' : 'הגדול הוא הקטן ועוד הטווח: ' + bdi(neg(minV) + ' + ' + neg(rangeV)) + '.');
          }
        }
        function answerYn(g) {
          guess = g; var lo = Math.min.apply(null, data), hi = Math.max.apply(null, data);
          if (g === answer) { show(answer ? 'נכון: ' + bdi(neg(added)) + ' מחוץ ל־' + bdi(neg(lo) + ' עד ' + neg(hi)) + ', ולכן הוא קצה חדש והטווח משתנה.' : 'נכון: הנתון בתוך הטווח, הקצוות לא השתנו.', true); ctx.sfx('correct'); }
          else { ctx.sfx('error'); show(answer ? 'הנתון ' + bdi(neg(added)) + ' מחוץ לקצוות ' + bdi(neg(lo) + ' ו־' + neg(hi)) + '. הוא הופך לקצה, והטווח גדל.' : 'הנתון בין הקצוות ' + bdi(neg(lo) + ' ו־' + neg(hi)) + ', ולכן הקצוות והטווח נשארים.'); }
        }
        function bump(d) { guess = clamp(guess + d, -40, 60); box.querySelector('#bgValue').textContent = neg(guess); box.querySelector('[data-note]').hidden = true; }
        wireStepper(box, 'bg', bump);
        box.querySelector('[data-check]').addEventListener('click', check);
        box.querySelector('[data-yes]').addEventListener('click', function () { answerYn(1); });
        box.querySelector('[data-no]').addEventListener('click', function () { answerYn(0); });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
