/**
 * אוריינות נתונים וביקורת ייצוג — כיתה ח׳: ציר שאינו מתחיל באפס,
 * השוואה הוגנת באחוזים, ומסקנה שנשענת רק על מי שנבדק.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var GOOD = '#1d7a46', BAD = '#b91c1c', MUTED = '#475569', WARM = '#b45309';
  var W = 402, H = 230;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
  function textSvg(x, y, value, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" font-weight="700" fill="' + (color || INK) + '" text-anchor="' + (anchor || 'middle') + '">' + value + '</text>';
  }
  function heSvg(x, y, value, size, color, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="'
      + (size || 13) + '" font-weight="700" fill="' + (color || MUTED) + '" text-anchor="' + (anchor || 'middle') + '">' + value + '</text>';
  }
  function stepperHtml(label, id, downId, upId, down, up) {
    return '<div class="unit" style="justify-content:center;flex-wrap:wrap"><b style="font-size:13px">' + label + '</b>'
      + '<button type="button" id="' + downId + '" aria-label="' + down + '" style="min-width:44px;min-height:44px">−</button>'
      + '<span id="' + id + '" role="spinbutton" tabindex="0" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"'
      + ' aria-valuetext="0" style="box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:56px;min-height:44px;'
      + 'font-family:Secular One,sans-serif;font-size:20px" dir="ltr">0</span>'
      + '<button type="button" id="' + upId + '" aria-label="' + up + '" style="min-width:44px;min-height:44px">+</button></div>';
  }
  function bindStepper(box, valueId, downId, upId, getV, setV, step) {
    box.querySelector('#' + downId).addEventListener('click', function () { setV(getV() - step); });
    box.querySelector('#' + upId).addEventListener('click', function () { setV(getV() + step); });
    box.querySelector('#' + valueId).addEventListener('keydown', function (event) {
      var d = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      event.preventDefault(); setV(getV() + d * step);
    });
  }
  function showValue(box, valueId, v, text) {
    var n = box.querySelector('#' + valueId);
    n.textContent = text; n.setAttribute('aria-valuenow', String(v)); n.setAttribute('aria-valuetext', text);
  }

  /* סצנה 1: מזיזים את תחילת הציר ורואים איך יחס הגבהים משתנה. */
  var STOPS = [100, 80, 60, 40, 20, 0];
  function axisScene(ctx) {
    var idx = 0, diff = 0, done = false, dragging = false;
    var Y0 = 40, DY = 30, BASE = 190, PH = 150, HX = 362;
    function barH(v, b) { return (v - b) / (125 - b) * PH; }
    function ratioText(b) {
      var r = Math.round((120 - b) / (105 - b) * 100) / 100;
      return m((120 - b) + ' ÷ ' + (105 - b) + ' ≈ ' + r);
    }
    var svg = '<rect x="8" y="8" width="386" height="214" rx="16" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>'
      + '<line x1="40" y1="' + BASE + '" x2="320" y2="' + BASE + '" stroke="' + INK + '" stroke-width="2.5"/>'
      + '<rect id="bar1" x="90" width="60" fill="' + MAIN + '" rx="4"/><rect id="bar2" x="200" width="60" fill="' + WARM + '" rx="4"/>'
      + '<text id="val1" x="120" direction="ltr" font-family="Secular One, sans-serif" font-size="16" font-weight="700" fill="' + INK + '" text-anchor="middle">105</text>'
      + '<text id="val2" x="230" direction="ltr" font-family="Secular One, sans-serif" font-size="16" font-weight="700" fill="' + INK + '" text-anchor="middle">120</text>'
      + heSvg(40, 207, 'תחילת הציר:', 12, MUTED, 'start')
      + '<text id="baseLbl" x="112" y="207" direction="ltr" font-family="Secular One, sans-serif" font-size="14" font-weight="700" fill="' + INK + '">100</text>'
      + '<line x1="' + HX + '" y1="' + Y0 + '" x2="' + HX + '" y2="' + (Y0 + 5 * DY) + '" stroke="' + LINE + '" stroke-width="6" stroke-linecap="round"/>';
    STOPS.forEach(function (b, i) {
      svg += '<circle cx="' + HX + '" cy="' + (Y0 + i * DY) + '" r="4" fill="' + MUTED + '"/>'
        + textSvg(HX - 28, Y0 + i * DY + 5, String(b), 12, MUTED, 'end');
    });
    svg += '<g id="axHandle" tabindex="0" role="slider" aria-label="תחילת הציר" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" style="cursor:grab">'
      + '<circle id="axKnob" cx="' + HX + '" r="22" fill="' + SOFT + '" stroke="' + MAIN + '" stroke-width="3"/>'
      + '<text id="axKnobTxt" x="' + HX + '" direction="ltr" font-family="Secular One, sans-serif" font-size="14" font-weight="700" fill="' + INK + '" text-anchor="middle">100</text></g>';
    ctx.draw(svg);
    function render() {
      var b = STOPS[idx];
      [['bar1', 'val1', 105], ['bar2', 'val2', 120]].forEach(function (p) {
        var h = barH(p[2], b);
        ctx.el(p[0]).setAttribute('y', String(BASE - h)); ctx.el(p[0]).setAttribute('height', String(h));
        ctx.el(p[1]).setAttribute('y', String(BASE - h - 7));
      });
      ctx.el('baseLbl').textContent = String(b);
      ctx.el('axKnob').setAttribute('cy', String(Y0 + idx * DY));
      ctx.el('axKnobTxt').setAttribute('y', String(Y0 + idx * DY + 5));
      ctx.el('axKnobTxt').textContent = String(b);
      var hd = ctx.el('axHandle');
      hd.setAttribute('aria-valuenow', String(b)); hd.setAttribute('aria-valuetext', 'הציר מתחיל ב־' + b);
      ctx.caption('יחס הגבהים: ' + ratioText(b));
    }
    function setIdx(i) {
      var n = clamp(i, 0, STOPS.length - 1);
      if (n === idx) return;
      idx = n; ctx.sfx('tick'); render();
      if (idx === 5) ctx.note('הציר מתחיל באפס. הגבהים הם הערכים עצמם, והיחס בין העמודות הוא ' + ratioText(0) + ', כלומר הפרש קטן. עכשיו הזן את הפרש הערכים.');
      else if (idx === 0) ctx.note('הציר מתחיל ב־' + m('100') + ': העמודות נראות בגובה ' + m('5') + ' ו־' + m('20') + ', פי ' + m('4') + '. אבל הערכים הם ' + m('105') + ' ו־' + m('120') + '.');
      else ctx.note('הציר מתחיל ב־' + m(String(STOPS[idx])) + '. הגובה הוא הערך פחות תחילת הציר, ולכן היחס בין הגבהים עדיין אינו יחס הערכים.');
    }
    function setDiff(v) { diff = clamp(v, 0, 40); showValue(box, 'diffRead', diff, String(diff)); }
    ctx.button('הורד תחילת ציר', function () { setIdx(idx + 1); }, { id: 'axisDown', target: 'axisDown' });
    ctx.button('העלה תחילת ציר', function () { setIdx(idx - 1); }, { id: 'axisUp', ghost: true });
    var box = ctx.extra('<div class="sceneStrip" style="display:flex;flex-direction:column;gap:8px">'
      + stepperHtml('הפרש הערכים', 'diffRead', 'diffDown', 'diffUp', 'הפחת 1 מההפרש', 'הוסף 1 להפרש') + '</div>');
    bindStepper(box, 'diffRead', 'diffDown', 'diffUp', function () { return diff; }, setDiff, 1);
    ctx.button('בדוק הפרש', function () {
      if (idx !== 5) { ctx.sfx('error'); ctx.note('קודם הורד את תחילת הציר עד אפס, ורק אז חשב את הפרש הערכים.'); return; }
      if (diff !== 15) {
        ctx.sfx('error');
        ctx.note(diff === 20 || diff === 5 ? 'זה הפרש גבהים מהציר שהתחיל ב־' + m('100') + '. הפרש הערכים הוא ' + m('120 − 105') + '.'
          : 'הפרש הערכים הוא הגדול פחות הקטן: ' + m('120 − 105') + '. בדוק את החיסור.');
        return;
      }
      if (done) return;
      done = true; ctx.sfx('correct');
      ctx.note('נכון: ' + m('120 − 105 = 15') + '. זה ' + m('15 ÷ 105 ≈ 14.3%') + ', בערך ' + m('14%') + ' — לא פי ' + m('4') + '.', 'good');
      ctx.solved();
    }, { id: 'axisCheck', target: 'axisCheck' });
    ctx.register('axisHandle', ctx.el('axHandle'));
    ctx.register('axisBox', box);
    ctx.el('axHandle').addEventListener('keydown', function (event) {
      var d = event.key === 'ArrowDown' || event.key === 'ArrowLeft' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowRight' ? -1 : 0;
      if (!d) return;
      event.preventDefault(); setIdx(idx + d);
    });
    ctx.drag(ctx.svg, {
      start: function (x, y) { dragging = x > 290; if (dragging) setIdx(Math.round((y - Y0) / DY)); },
      move: function (x, y) { if (dragging) setIdx(Math.round((y - Y0) / DY)); },
      end: function () { dragging = false; }
    });
    ctx.note('גרור את הידית בצד, או לחץ על כפתורי הציר, או השתמש בחיצים למעלה ולמטה כשהידית בפוקוס.');
    render();
  }

  /* סצנה 2: משווים כיתות בגדלים שונים באחוזים. */
  function compareScene(ctx) {
    var pa = 0, pb = 0, checked = false, done = false;
    var rows = [['א', 12, 30, 20], ['ב', 15, 60, 120]];
    var svg = '<rect x="8" y="8" width="386" height="214" rx="16" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>';
    rows.forEach(function (r, i) {
      var y = r[3];
      svg += heSvg(201, y + 14, 'כיתה ' + r[0] + '׳: ' + m(String(r[1])) + ' מתוך ' + m(String(r[2])) + ' בחרו פיצה', 14, INK)
        + '<rect x="70" y="' + (y + 30) + '" width="260" height="28" rx="8" fill="#f1f5f9" stroke="' + LINE + '"/>'
        + '<rect id="fill' + i + '" x="70" y="' + (y + 30) + '" width="0" height="28" rx="8" fill="' + (i ? WARM : MAIN) + '"/>'
        + '<text id="pct' + i + '" x="340" y="' + (y + 50) + '" direction="ltr" font-family="Secular One, sans-serif" font-size="15" font-weight="700" fill="' + INK + '">0%</text>';
    });
    svg += textSvg(70, 106, '0%', 11, MUTED) + textSvg(330, 106, '100%', 11, MUTED);
    ctx.draw(svg);
    function paint() {
      [pa, pb].forEach(function (p, i) {
        ctx.el('fill' + i).setAttribute('width', String(p * 2.6));
        ctx.el('pct' + i).textContent = p + '%';
      });
      showValue(box, 'pctA', pa, String(pa)); showValue(box, 'pctB', pb, String(pb));
    }
    function setA(v) { pa = clamp(Math.round(v / 5) * 5, 0, 100); checked = false; paint(); }
    function setB(v) { pb = clamp(Math.round(v / 5) * 5, 0, 100); checked = false; paint(); }
    var box = ctx.extra('<div class="sceneStrip" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">'
      + stepperHtml('אחוז כיתה א׳', 'pctA', 'aDown', 'aUp', 'הפחת 5 אחוז מכיתה א׳', 'הוסף 5 אחוז לכיתה א׳')
      + stepperHtml('אחוז כיתה ב׳', 'pctB', 'bDown', 'bUp', 'הפחת 5 אחוז מכיתה ב׳', 'הוסף 5 אחוז לכיתה ב׳') + '</div>');
    bindStepper(box, 'pctA', 'aDown', 'aUp', function () { return pa; }, setA, 5);
    bindStepper(box, 'pctB', 'bDown', 'bUp', function () { return pb; }, setB, 5);
    ctx.register('pcts', box);
    ctx.button('בדוק אחוזים', function () {
      if (pa !== 40) {
        ctx.sfx('error');
        ctx.note('כיתה א׳: מחלקים את מספר הבוחרים בגודל הכיתה: ' + m('12 ÷ 30') + '. כמה זה באחוזים?');
        return;
      }
      if (pb !== 25) {
        ctx.sfx('error');
        ctx.note('כיתה ב׳: מחלקים ב־' + m('60') + ', לא ב־' + m('30') + ': ' + m('15 ÷ 60') + '. כמה זה באחוזים?');
        return;
      }
      checked = true; ctx.sfx('correct');
      ctx.note('נכון: ' + m('12 ÷ 30 = 40%') + ' ו־' + m('15 ÷ 60 = 25%') + '. עכשיו בחר איזו כיתה אוהבת יותר פיצה.', 'good');
    }, { id: 'pctCheck', target: 'pctCheck' });
    ctx.button('כיתה א׳ אוהבת יותר', function () {
      if (!checked) { ctx.sfx('error'); ctx.note('קודם הזן ובדוק את שני האחוזים.'); return; }
      if (done) return;
      done = true; ctx.sfx('correct');
      ctx.note('נכון: ' + m('40%') + ' גדול מ־' + m('25%') + '. בכיתה ב׳ יש יותר בוחרים בפועל, אך גם יותר תלמידים.', 'good');
      ctx.solved();
    }, { id: 'pickA', ghost: true });
    ctx.button('כיתה ב׳ אוהבת יותר', function () {
      if (!checked) { ctx.sfx('error'); ctx.note('קודם הזן ובדוק את שני האחוזים.'); return; }
      ctx.sfx('error');
      ctx.note('השוואת ' + m('15') + ' ל־' + m('12') + ' מתעלמת מגודל הכיתה. באחוזים: ' + m('25%') + ' מול ' + m('40%') + '.');
    }, { id: 'pickB', ghost: true });
    ctx.caption('השלם אחוז לכל כיתה בכפתורי הפלוס והמינוס או בחיצים');
    ctx.note('הזן את שני האחוזים בקפיצות של ' + m('5') + ', בדוק, ובחר איזו כיתה אוהבת יותר.');
    paint();
  }

  /* סצנה 3: ממיינים טענות — מה נכון לגבי הנשאלים ומה פוגע בהכללה. */
  function sampleScene(ctx) {
    var tags = [
      { t: 'החישוב ' + m('36 ÷ 40 = 90%') + ' נכון', s: 'חישוב נכון', side: 'a', no: 'החישוב עצמו נכון, ולכן הוא מתאים לעמודה על הנשאלים ולא לטענה על כל בית הספר.' },
      { t: 'נשאלו רק ' + m('40') + ' מתוך ' + m('600'), s: 'רק 40 מתוך 600', side: 'b', no: 'המדגם קטן מכל בית הספר, ולכן הוא פוגע בהכללה — לא רק מחזק את החישוב.' },
      { t: 'נשאלו במגרש הכדורסל', s: 'מגרש כדורסל', side: 'b', no: 'מי שנמצא במגרש כדורסל אוהב ספורט יותר מהממוצע, ולכן המקום פוגע בהכללה.' },
      { t: 'כל ' + m('40') + ' הנשאלים ענו', s: 'כולם ענו', side: 'a', no: 'מדובר בנשאלים עצמם: כולם ענו, ולכן הנתונים שלהם שלמים. זה לא מתקן את הבחירה של מי נשאל.' },
      { t: 'מי שלא הגיע למגרש לא נשאל', s: 'מי שלא הגיע', side: 'b', no: 'חלק מהתלמידים לא הייתה להם אפשרות להיבחר. זה פוגע בהכללה לכל בית הספר.' }
    ];
    var cur = 0, sorted = [], dragging = false, finished = false, sortBtns = [];
    var CX = 201, CY = 52;
    var svg = '<rect x="8" y="8" width="386" height="214" rx="16" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>'
      + '<rect x="212" y="104" width="170" height="106" rx="12" fill="#e9f9ef" stroke="' + GOOD + '" stroke-width="2"/>'
      + '<rect x="20" y="104" width="170" height="106" rx="12" fill="#fdeee4" stroke="' + WARM + '" stroke-width="2"/>'
      + heSvg(297, 122, 'נכון לגבי הנשאלים', 13, GOOD) + heSvg(105, 122, 'פוגע בהכללה לכולם', 13, WARM)
      + '<g id="zoneA"></g><g id="zoneB"></g>'
      + '<g id="tagCard" tabindex="0" role="button" aria-label="כרטיס טענה">'
      + '<rect x="-150" y="-26" width="300" height="52" rx="12" fill="' + SOFT + '" stroke="' + MAIN + '" stroke-width="2.5"/>'
      + '<text id="tagTxt" x="0" y="5" direction="rtl" font-family="Heebo, sans-serif" font-size="14" font-weight="700" fill="' + INK + '" text-anchor="middle"></text></g>';
    ctx.draw(svg);
    function plain(s) { return s.replace(/[\u2066\u2069]/g, ''); }
    function paint() {
      var card = ctx.el('tagCard');
      if (cur >= tags.length) { card.setAttribute('visibility', 'hidden'); }
      else {
        card.setAttribute('visibility', 'visible'); card.setAttribute('transform', 'translate(' + CX + ' ' + CY + ')');
        ctx.el('tagTxt').textContent = tags[cur].t;
        card.setAttribute('aria-label', 'כרטיס טענה ' + (cur + 1) + ' מתוך ' + tags.length + ': ' + plain(tags[cur].t) + '. חץ ימינה: נכון לגבי הנשאלים. חץ שמאלה: פוגע בהכללה.');
      }
      ['a', 'b'].forEach(function (side) {
        var html = '';
        sorted.filter(function (i) { return tags[i].side === side; }).forEach(function (i, k) {
          html += heSvg(side === 'a' ? 297 : 105, 148 + k * 20, tags[i].s, 12, INK);
        });
        ctx.el(side === 'a' ? 'zoneA' : 'zoneB').innerHTML = html;
      });
      ctx.caption('כרטיסים שמוינו: ' + m(String(sorted.length)) + ' מתוך ' + m(String(tags.length)));
    }
    function sortTo(side) {
      if (cur >= tags.length) return;
      var tag = tags[cur];
      if (tag.side !== side) { ctx.sfx('error'); ctx.note(tag.no); paint(); return; }
      sorted.push(cur); cur += 1; ctx.sfx('tick'); paint();
      if (cur < tags.length) { ctx.note('מיון נכון. עבור לכרטיס הבא.'); return; }
      sortBtns.forEach(function (b) { b.disabled = true; });
      ctx.note('כל הכרטיסים מוינו. עכשיו בחר את הניסוח שנשען רק על מה שנבדק.', 'good');
      ctx.sfx('correct');
      [['90% מתלמידי בית הספר, כלומר ' + m('540') + ' תלמידים, אוהבים ספורט', 'החישוב ' + m('90% × 600 = 540') + ' נכון, אבל הוא מניח שהמדגם מייצג את כולם. הוא לא.'],
        ['90% מ־' + m('40') + ' הנשאלים אוהבים ספורט', ''],
        ['הסקר גדול מספיק, ולכן ' + m('90%') + ' בכל בית הספר', 'ארבעים תלמידים במגרש כדורסל אינם מייצגים את כולם, גם אם הם הרבה.']
      ].forEach(function (c, k) {
        ctx.button(c[0], function () {
          if (finished) return;
          if (c[1]) { ctx.sfx('error'); ctx.note(c[1]); return; }
          finished = true; ctx.sfx('correct');
          ctx.note('נכון: ' + m('36 ÷ 40 = 90%') + ' נכון לגבי הנשאלים בלבד. על ' + m('600') + ' התלמידים אי אפשר להסיק כלום מהסקר הזה.', 'good');
          ctx.solved();
        }, { id: 'conclusion' + k, ghost: true });
      });
    }
    sortBtns.push(ctx.button('נכון לגבי הנשאלים', function () { sortTo('a'); }, { id: 'sortA', target: 'sortA' }));
    sortBtns.push(ctx.button('פוגע בהכללה', function () { sortTo('b'); }, { id: 'sortB', ghost: true }));
    ctx.register('tagCard', ctx.el('tagCard'));
    ctx.el('tagCard').addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') { event.preventDefault(); sortTo('a'); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); sortTo('b'); }
    });
    var lastX = CX;
    ctx.drag(ctx.svg, {
      start: function (x, y) { dragging = y < 100 && cur < tags.length; lastX = x; },
      move: function (x, y) {
        if (!dragging) return;
        lastX = x;
        ctx.el('tagCard').setAttribute('transform', 'translate(' + clamp(x, 150, 252) + ' ' + clamp(y, 34, 80) + ')');
      },
      end: function () {
        if (!dragging) return;
        dragging = false;
        if (lastX > 241) sortTo('a'); else if (lastX < 161) sortTo('b'); else paint();
      }
    });
    ctx.note('גרור כל כרטיס לעמודה, או לחץ על אחד משני הכפתורים, או השתמש בחצים ימינה ושמאלה כשהכרטיס בפוקוס.');
    paint();
  }

  function barArt(top, base, bars) {
    var s = '<svg viewBox="0 0 150 100" width="150" height="100" role="img" aria-hidden="true"><rect x="0" y="0" width="150" height="100" rx="10" fill="#fff" stroke="' + LINE + '"/>';
    bars.forEach(function (b, i) {
      var h = (b - base) / (top - base) * 60;
      s += '<rect x="' + (30 + i * 55) + '" y="' + (82 - h) + '" width="36" height="' + h + '" fill="' + (i ? WARM : MAIN) + '"/>';
    });
    return s + '<text x="75" y="96" font-size="10" text-anchor="middle" fill="' + MUTED + '">' + base + '</text></svg>';
  }

  var steps = [
    {
      mode: 'intro', tA: 'גרף נכון — אבל הוגן?', sub: 'בודקים מה הגרף באמת מראה, ועל מי מותר להסיק.',
      tip: 'שלום, אני אליהו. שני הגרפים האלה מציגים בדיוק אותם נתונים. הגרף נכון, אבל האם הוא הוגן?',
      emoji: '📊', eq: '105 ו־120 — פי 4 או 14%?',
      art: '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' + barArt(125, 100, [105, 120]) + barArt(125, 0, [105, 120]) + '</div>',
      note: 'בסצנות אפשר לגרור, ללחוץ על כפתורי המסך או להשתמש במקלדת (Tab, Enter וחיצים). נבדוק ציר מטעה, השוואה באחוזים והכללה מסקר.',
      cue: 'מוכן לבדוק מה הגרף מסתיר?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'הציר לא מתחיל באפס',
      sub: 'העמודות ' + m('105') + ' ו־' + m('120') + ', והציר מתחיל ב־' + m('100') + '. הזז את תחילת הציר עד אפס בגרירה, בכפתורי המסך או בחיצים, ואז הזן את הפרש הערכים.',
      tip: 'גובה העמודה הוא הערך פחות תחילת הציר. הזז את הידית וראה איך היחס בין הגבהים משתנה.',
      cue: 'הורד את הציר לאפס והזן את הפרש הערכים', cueDone: 'ראית שהיחס פי ארבע נעלם כשהציר באפס. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'גרף עמודות לערכים 105 ו־120. ידית בצד מזיזה את תחילת הציר מ־100 עד 0, והיחס בין גובה העמודות מתעדכן.',
      nudge: { target: 'axisHandle', text: 'הזז את הידית כלפי מטה, או לחץ על הורד תחילת ציר.' }, setup: axisScene
    },
    {
      mode: 'quiz', tA: 'מה נכון בגרף?', sub: 'הציר מתחיל ב־' + m('100') + ' והעמודות הן ' + m('105') + ' ו־' + m('120') + '. מה נכון?',
      tip: 'חשב את הפרש הערכים ביחס לערך ההתחלתי, לא לפי הגבהים שנראים.',
      btn: 'המשך ←', win: 'נכון. הפרש הערכים הוא 15, ובערך 14% מהערך הראשון.',
      wrongSay: 'אל תשווה גבהים של עמודות. חשב את הפרש הערכים וחלק בערך ההתחלתי.',
      opts: [
        { t: 'הפרש הערכים הוא ' + m('15') + ', בערך ' + m('14%') + ' מ־' + m('105'), c: true, f: 'נכון: ' + m('15 ÷ 105 ≈ 0.143') + ', כלומר בערך ' + m('14%') + '.' },
        { t: 'העמודה של ' + m('120') + ' גבוהה פי ' + m('4'), f: 'זה יחס הגבהים ' + m('20 ÷ 5') + '. הגובה הוא הערך פחות תחילת הציר, ולא הערך עצמו.' },
        { t: 'יש עלייה של ' + m('20%'), f: 'חילקת את ' + m('20') + ' בתחילת הציר ' + m('100') + '. תחילת הציר אינה הערך ההתחלתי.' },
        { t: 'יש עלייה של ' + m('15%'), f: 'ההפרש נכון, אבל חילקת ב־' + m('100') + ' במקום ב־' + m('105') + '. מחלקים בערך ההתחלתי.' }
      ],
      hints: ['הערכים הם ' + m('105') + ' ו־' + m('120') + ', לא הגבהים בציור.', 'ההפרש בין הערכים הוא ' + m('120 − 105') + '.', 'חלק את ההפרש בערך ההתחלתי ' + m('105') + '.']
    },
    {
      mode: 'quiz', tA: 'אחוז שינוי', sub: 'מספר המנויים עלה מ־' + m('200') + ' ל־' + m('210') + '. בכמה אחוזים הוא עלה?',
      tip: 'אחוז שינוי הוא ההפרש חלקי הערך ההתחלתי.',
      btn: 'המשך ←', win: 'נכון. 10 ÷ 200 = 0.05, כלומר 5%.',
      wrongSay: 'חשב את ההפרש, ואז חלק אותו בערך שממנו התחלנו.',
      opts: [
        { t: m('5%'), c: true, f: 'נכון: ' + m('10 ÷ 200 = 0.05 = 5%') + '.' },
        { t: m('10%'), f: 'לקחת את ההפרש ' + m('10') + ' ככה שהוא אחוז. צריך לחלק אותו בערך ההתחלתי ' + m('200') + '.' },
        { t: m('4.8%'), f: 'חילקת ב־' + m('210') + ' הערך החדש. מחלקים בערך ההתחלתי ' + m('200') + '.' },
        { t: m('105%'), f: 'זה היחס ' + m('210 ÷ 200') + ' כאחוז מהערך ההתחלתי, ולא אחוז השינוי.' }
      ],
      hints: ['מה הערך ההתחלתי, ומה ההפרש?', 'ההפרש הוא ' + m('210 − 200') + '.', 'חלק ' + m('10') + ' ב־' + m('200') + ' והפוך לאחוזים.']
    },
    {
      mode: 'scene', tA: 'משווים כיתות בגדלים שונים',
      sub: 'כיתה א׳: ' + m('12') + ' מתוך ' + m('30') + ' בחרו פיצה. כיתה ב׳: ' + m('15') + ' מתוך ' + m('60') + '. הזן אחוזים בכפתורי הפלוס והמינוס או בחיצים.',
      tip: 'כשהקבוצות בגדלים שונים, משווים באחוזים: חלק את הבוחרים בגודל הכיתה.',
      cue: 'חשב שני אחוזים ובחר איזו כיתה אוהבת יותר', cueDone: 'השוואה הוגנת היא באחוזים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שני פסים: כיתה א׳ עם 12 מתוך 30 וכיתה ב׳ עם 15 מתוך 60. כל פס מתמלא לפי האחוז שהוזן.',
      nudge: { target: 'pcts', text: 'חלק את הבוחרים בגודל הכיתה, והזן את האחוז בכפתורים.' }, setup: compareScene
    },
    {
      mode: 'quiz', tA: 'איזו כיתה אוהבת יותר?', sub: 'כיתה א׳: ' + m('12') + ' מתוך ' + m('30') + ' בחרו פיצה. כיתה ב׳: ' + m('15') + ' מתוך ' + m('60') + '. מי אוהבת יותר באחוזים?',
      tip: 'חשב לכל כיתה בנפרד: בוחרים חלקי גודל הכיתה.',
      btn: 'המשך ←', win: 'נכון. 40% בכיתה א׳ מול 25% בכיתה ב׳.',
      wrongSay: 'השוואת מספרים מוחלטים לא מספיקה כשהכיתות בגדלים שונים.',
      opts: [
        { t: 'כיתה א׳: ' + m('40%') + ' מול ' + m('25%'), c: true, f: 'נכון: ' + m('12 ÷ 30 = 40%') + ' ו־' + m('15 ÷ 60 = 25%') + '.' },
        { t: 'כיתה ב׳, כי ' + m('15') + ' גדול מ־' + m('12'), f: m('15') + ' מתוך ' + m('60') + ' הם פחות מ־' + m('12') + ' מתוך ' + m('30') + '. מספר מוחלט לא מתחשב בגודל הכיתה.' },
        { t: 'שתיהן שוות, כי ההפרש רק ' + m('3'), f: 'ההפרש ' + m('3') + ' בין המספרים אינו משווה את השיעורים. השיעורים הם ' + m('40%') + ' ו־' + m('25%') + '.' },
        { t: 'אי אפשר לדעת', f: 'אפשר: מחשבים אחוז לכל כיתה ומשווים אותם. הנתונים מספיקים.' }
      ],
      hints: ['הכיתות אינן באותו גודל.', 'חשב ' + m('12 ÷ 30') + ' ו־' + m('15 ÷ 60') + '.', 'השווה את שני האחוזים שקיבלת.']
    },
    {
      mode: 'scene', tA: 'מסקנה שנשענת על הנתונים',
      sub: 'נשאלו ' + m('40') + ' תלמידים במגרש הכדורסל: ' + m('36') + ' אוהבים ספורט (' + m('90%') + '). מיין כל טענה בגרירה, בכפתורי המסך או בחצים, ובחר מסקנה.',
      tip: 'שאל את עצמך מי נשאל, איפה, ומי לא נשאל. רק אחר כך כתוב מסקנה.',
      cue: 'מיין חמישה כרטיסים ובחר ניסוח מבוסס', cueDone: 'ניסחת מסקנה רק על מי שנבדק. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'כרטיס טענה במרכז ושתי עמודות: נכון לגבי הנשאלים, ופוגע בהכללה לכולם. אחרי המיון בוחרים ניסוח למסקנה.',
      nudge: { target: 'tagCard', text: 'גרור את הכרטיס לעמודה, או השתמש בכפתורי המיון.' }, setup: sampleScene
    },
    {
      mode: 'quiz', tA: 'מה אפשר להסיק?', sub: m('36') + ' מתוך ' + m('40') + ' תלמידים שנשאלו במגרש הכדורסל אוהבים ספורט. מה אפשר להסיק על ' + m('600') + ' תלמידי בית הספר?',
      tip: 'בדוק אם הנשאלים מייצגים את כל בית הספר.',
      btn: 'לסיכום ←', win: 'נכון. המסקנה מוגבלת לנשאלים, כי המדגם לא מייצג.',
      wrongSay: 'חישוב נכון עדיין לא מצדיק הכללה, אם המדגם לא מייצג.',
      opts: [
        { t: 'רק על הנשאלים; המדגם אינו מייצג', c: true, f: 'נכון: ' + m('36 ÷ 40 = 90%') + ' מתאר את הנשאלים. ' + m('40') + ' תלמידים במגרש הכדורסל אינם מייצגים את כל בית הספר.' },
        { t: m('540') + ' תלמידים בבית הספר אוהבים ספורט', f: m('90% × 600 = 540') + ' הוא חישוב נכון, אך הוא מכליל מקבוצה לא מייצגת.' },
        { t: 'המדגם גדול מספיק, כי ' + m('40') + ' זה הרבה', f: 'גודל המדגם לא מספיק כשמקום הדגימה מטה את התוצאה: במגרש כדורסל יש יותר אוהבי ספורט.' },
        { t: m('90%') + ' מכל בית הספר, כי ' + m('36 ÷ 40 = 0.9'), f: 'האחוז חושב נכון, אבל הוא נכון רק לגבי הנשאלים. הוא לא נשאר נכון לכולם.' }
      ],
      hints: ['איפה נשאלו התלמידים?', 'האם מי שלא הגיע למגרש יכול היה להיבחר?', 'כתוב מסקנה רק על הקבוצה שנבדקה.']
    },
    {
      mode: 'finish', tA: 'הבדיקה הושלמה', sub: 'גרף נכון עדיין יכול להטעות, ומסקנה צריכה להישען על מי שנבדק.',
      tip: 'כל הכבוד. עכשיו אתה יודע לבדוק ציר, להשוות באחוזים ולנסח מסקנה זהירה.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'שלושה כללים לקורא נבון:',
      formula: 'בודקים מאיפה הציר מתחיל · משווים באחוזים כשהקבוצות שונות · כותבים מסקנה רק על מי שנבדק'
    }
  ];

  window.NoamGame.boot({
    slug: 'data-literacy-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'קריאת ערכים בציר שאינו מתחיל באפס', math: '15 ÷ 105 ≈ 14%' },
      { step: 3, name: 'חישוב אחוז שינוי', math: '10 ÷ 200 = 5%' },
      { step: 5, name: 'השוואה באחוזים בין קבוצות שונות', math: '12 ÷ 30 = 40%' },
      { step: 7, name: 'ניסוח מסקנה על הנשאלים בלבד', math: '36 ÷ 40 = 90%' }
    ],
    bonus: {
      label: 'מחולל גרפים מטעים 🎲', closeLabel: 'סגור את המחולל',
      hint: 'מגרילים גרף עם ציר מקוצץ, ומוצאים כמה הוא מטעה.',
      setup: function (box, ctx) {
        var STARTS = [20, 40, 50, 60];
        var b = 0, h1 = 0, h2 = 0, phase = 1, guess = 0, okNode = null, readNode = null, bigStep = 100, smallStep = 0, chartNode = null, qNode = null;
        function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function fmt(v) { return phase === 1 ? String(v / 100) : (v / 100).toFixed(2); }
        function chart() {
          var top = Math.max(h1, h2), s = '<svg viewBox="0 0 200 110" width="200" height="110" role="img" aria-label="גרף עמודות עם ציר שמתחיל ב־'
            + b + '" dir="ltr"><rect width="200" height="110" rx="10" fill="#fff" stroke="' + LINE + '"/>';
          [h1, h2].forEach(function (h, i) {
            var px = h / top * 70;
            s += '<rect x="' + (45 + i * 70) + '" y="' + (88 - px) + '" width="40" height="' + px + '" fill="' + (i ? WARM : MAIN) + '"/>'
              + '<text x="' + (65 + i * 70) + '" y="' + (84 - px) + '" font-size="12" font-weight="700" text-anchor="middle" fill="' + INK + '">' + (b + h) + '</text>';
          });
          return s + '<text x="100" y="105" font-size="10" text-anchor="middle" fill="' + MUTED + '">' + b + '</text></svg>';
        }
        function roll() {
          b = STARTS[rnd(0, 3)];
          h1 = rnd(5, 12); var r = rnd(2, 4); h2 = h1 * r;
          phase = 1; guess = 0; draw();
        }
        function draw() {
          chartNode.innerHTML = chart();
          qNode.innerHTML = phase === 1
            ? 'הציר מתחיל ב־' + bdi(String(b)) + '. פי כמה נראית העמודה הגבוהה מהנמוכה?'
            : 'ומה היחס האמיתי בין הערכים ' + bdi(String(b + h2)) + ' ו־' + bdi(String(b + h1)) + '? עגל לשתי ספרות אחרי הנקודה.';
          bigStep = phase === 1 ? 100 : 10; smallStep = phase === 1 ? 0 : 1;
          box.querySelector('[data-bsmall-down]').hidden = !smallStep; box.querySelector('[data-bsmall-up]').hidden = !smallStep;
          box.querySelector('[data-bbig-down]').setAttribute('aria-label', phase === 1 ? 'הפחת 1' : 'הפחת 0.1');
          box.querySelector('[data-bbig-up]').setAttribute('aria-label', phase === 1 ? 'הוסף 1' : 'הוסף 0.1');
          setGuess(guess); okNode.hidden = true;
        }
        function setGuess(v) {
          guess = clamp(v, 0, 500);
          readNode.textContent = fmt(guess); readNode.setAttribute('aria-valuenow', String(guess / 100)); readNode.setAttribute('aria-valuetext', fmt(guess));
        }
        box.innerHTML = '<div class="bTitle">מחולל גרפים מטעים</div><div data-bchart style="display:flex;justify-content:center"></div>'
          + '<div class="bSub" data-bq></div>'
          + '<div class="stepper"><div class="unit" dir="ltr">'
          + '<button type="button" data-bbig-down style="min-width:44px;min-height:44px">−</button>'
          + '<button type="button" data-bsmall-down aria-label="הפחת 0.01" style="min-width:44px;min-height:44px" hidden>−.01</button>'
          + '<span class="var math" data-bread role="spinbutton" tabindex="0" aria-label="תשובה" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0" style="min-width:60px">0</span>'
          + '<button type="button" data-bsmall-up aria-label="הוסף 0.01" style="min-width:44px;min-height:44px" hidden>+.01</button>'
          + '<button type="button" data-bbig-up style="min-width:44px;min-height:44px">+</button></div></div>'
          + '<div class="bOk" data-bok role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-bcheck style="min-height:44px">בדוק תשובה</button>'
          + '<button type="button" class="bDice" data-broll style="min-height:44px">🎲 גרף חדש</button>';
        chartNode = box.querySelector('[data-bchart]'); qNode = box.querySelector('[data-bq]');
        readNode = box.querySelector('[data-bread]'); okNode = box.querySelector('[data-bok]');
        box.querySelector('[data-bbig-down]').addEventListener('click', function () { setGuess(guess - bigStep); });
        box.querySelector('[data-bbig-up]').addEventListener('click', function () { setGuess(guess + bigStep); });
        box.querySelector('[data-bsmall-down]').addEventListener('click', function () { setGuess(guess - smallStep); });
        box.querySelector('[data-bsmall-up]').addEventListener('click', function () { setGuess(guess + smallStep); });
        readNode.addEventListener('keydown', function (event) {
          var d = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
          var amount = phase === 1 ? 100 : 1;
          if (event.key === 'PageUp') { d = 1; amount = bigStep; } else if (event.key === 'PageDown') { d = -1; amount = bigStep; }
          if (!d) return;
          event.preventDefault();
          setGuess(guess + d * amount);
        });
        box.querySelector('[data-bcheck]').addEventListener('click', function () {
          okNode.hidden = false;
          var ans = phase === 1 ? h2 / h1 * 100 : Math.round((b + h2) / (b + h1) * 100);
          if (guess !== ans) {
            ctx.sfx('error'); okNode.style.color = BAD;
            okNode.textContent = phase === 1 ? 'השווה את הגבהים בציור: גובה העמודה הגבוהה חלקי גובה הנמוכה.'
              : 'היחס האמיתי הוא הערך הגדול חלקי הערך הקטן, בלי להפחית את תחילת הציר.';
            return;
          }
          ctx.sfx('correct'); okNode.style.color = GOOD;
          if (phase === 1) {
            okNode.textContent = 'נכון: פי ' + h2 / h1 + ' בגובה, כי ' + h2 + ' ÷ ' + h1 + '. עכשיו מצא את היחס האמיתי.';
            phase = 2; guess = 0; draw(); okNode.hidden = false;
          } else okNode.textContent = 'נכון: ' + (b + h2) + ' ÷ ' + (b + h1) + ' ≈ ' + (guess / 100).toFixed(2) + '. הגרף הגזים בהרבה.';
        });
        box.querySelector('[data-broll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
