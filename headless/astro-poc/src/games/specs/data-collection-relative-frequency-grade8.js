/** איסוף נתונים, שכיחות ושכיחות יחסית: מדגם מייצג, שבר מצומצם, אחוזים ומכנה משתנה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var WIDTH = 402;
  var MINUS = '−';
  var NAMES = ['כלב', 'חתול', 'ציפור', 'דג'];
  var COUNTS = [8, 6, 2, 4];
  var PCTS = [40, 30, 10, 20];
  var FR = [[2, 5], [3, 10], [1, 10], [1, 5]];
  var SEQ = 'dcdfdbcdfdcdcfbdcfdc';
  var ICON = { d: '🐶', c: '🐱', b: '🐦', f: '🐠' };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function sum(list) { return list.reduce(function (a, b) { return a + b; }, 0); }
  function bdi(v) { return '<bdi class="math" dir="ltr">' + v + '</bdi>'; }
  function frac(top, bottom) {
    return '<span style="display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.25;margin:0 5px;font-family:Secular One,sans-serif" dir="ltr">'
      + '<span style="padding:0 7px;border-bottom:2px solid currentColor">' + bdi(top) + '</span><span>' + bdi(bottom) + '</span></span>';
  }
  function mathSvg(id, x, y, text, colour, size) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" text-anchor="middle" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text) {
    return '<text x="' + x + '" y="' + y + '" font-family="Heebo, sans-serif" font-size="14" font-weight="700" text-anchor="middle" fill="' + PAL.ink + '">' + text + '</text>';
  }
  /** שליטה במספר: כפתורי פחות ועוד, וערך שמקבל חיצים ו-PageUp ו-PageDown. */
  function ctlHtml(id, label) {
    return '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="' + id + 'Minus" aria-label="הקטן: ' + label + '">−</button>'
      + '<bdi class="var math" dir="ltr" id="' + id + 'Value" tabindex="0" role="spinbutton" aria-label="' + label + '" style="min-width:44px;display:inline-block">0</bdi>'
      + '<button type="button" id="' + id + 'Plus" aria-label="הגדל: ' + label + '">+</button></div></div>';
  }
  function wireCtl(box, id, step, go) {
    box.querySelector('#' + id + 'Minus').addEventListener('click', function () { go(-step); });
    box.querySelector('#' + id + 'Plus').addEventListener('click', function () { go(step); });
    box.querySelector('#' + id + 'Value').addEventListener('keydown', function (event) {
      var d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 5, PageDown: -step * 5 }[event.key];
      if (d) { event.preventDefault(); go(d); }
    });
  }
  function paintCtl(box, id, text, now) {
    var node = box.querySelector('#' + id + 'Value');
    node.textContent = text; node.setAttribute('aria-valuenow', String(now));
  }
  function chipStyle() {
    return 'min-height:44px;min-width:44px;padding:6px 10px;border:2px solid ' + PAL.main + ';border-radius:12px;color:' + PAL.dark + ';background:#fff;font:700 14px Heebo,sans-serif;text-align:center;line-height:1.3';
  }
  function setPressed(node, on) {
    node.setAttribute('aria-pressed', String(on));
    node.style.background = on ? PAL.warmSoft : '#fff';
  }
  function stripHtml(items) {
    return '<div class="sceneStrip" style="grid-template-columns:repeat(' + items.length + ',1fr)">' + items.map(function (it) {
      return '<div><b>' + it[0] + '</b><span class="math" dir="ltr" id="' + it[1] + '"></span></div>';
    }).join('') + '</div>';
  }

  /** עמודות עם ידית: גרירה, חיצים וכפתורים מעדכנים את אותם ערכים. */
  function barsScene(cfg) {
    return function (ctx) {
      var vals = cfg.start.slice(), solvedOnce = false, base = 215, H = 165, cx = [75, 165, 255, 345];
      var drawing = hebSvg(201, 22, cfg.title) + '<line x1="30" y1="' + base + '" x2="372" y2="' + base + '" stroke="' + PAL.ink + '" stroke-width="2"/>';
      NAMES.forEach(function (name, i) {
        drawing += '<rect id="bar' + i + '" x="' + (cx[i] - 27) + '" width="54" rx="4" fill="' + PAL.line + '" stroke="' + PAL.dark + '" stroke-width="1.5"/>'
          + hebSvg(cx[i], base + 26, name)
          + '<g id="h' + i + '" tabindex="0" role="slider" aria-label="' + cfg.what + ' של ' + name + '; חיצים משנים, PageUp ו־PageDown משנים בעשר" aria-valuemin="0" aria-valuemax="' + cfg.max + '" aria-valuenow="0" style="cursor:grab">'
          + '<rect x="-28" y="-28" width="56" height="56" rx="10" fill="transparent"/>'
          + '<circle r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>' + mathSvg('val' + i, 0, -17, '', PAL.dark, 15) + '</g>';
      });
      ctx.draw(drawing);
      var cells = NAMES.map(function (name, i) { return '<div style="text-align:center"><b>' + name + '</b>' + ctlHtml('c' + i, cfg.what + ' של ' + name) + '</div>'; }).join('');
      var box = ctx.extra((cfg.pre || '') + '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">' + cells + '</div>' + stripHtml([['סכום', 'bsum']]));
      ctx.register('barControls', box);
      function put(i, v) { vals[i] = clamp(v, 0, cfg.max); ctx.sfx('tick'); update(true); }
      function update(acted) {
        NAMES.forEach(function (_, i) {
          var h = H * vals[i] / cfg.max, handle = ctx.el('h' + i), bar = ctx.el('bar' + i);
          bar.setAttribute('y', base - h); bar.setAttribute('height', h);
          handle.setAttribute('transform', 'translate(' + cx[i] + ' ' + (base - h) + ')'); handle.setAttribute('aria-valuenow', vals[i]);
          ctx.el('val' + i).textContent = vals[i] + cfg.suffix;
          paintCtl(box, 'c' + i, vals[i] + cfg.suffix, vals[i]);
        });
        box.querySelector('#bsum').textContent = sum(vals) + cfg.suffix;
        var res = cfg.check(vals);
        ctx.note(res.text, res.ok ? 'good' : undefined);
        if (res.ok && acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
      }
      NAMES.forEach(function (_, i) {
        var handle = ctx.el('h' + i);
        wireCtl(box, 'c' + i, 1, function (d) { put(i, vals[i] + d); });
        handle.addEventListener('keydown', function (event) {
          var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[event.key];
          if (event.key === 'Home') { event.preventDefault(); put(i, 0); return; }
          if (event.key === 'End') { event.preventDefault(); put(i, cfg.max); return; }
          if (d) { event.preventDefault(); put(i, vals[i] + d); }
        });
        ctx.drag(handle, { move: function (x, y) { put(i, Math.round((base - y) / H * cfg.max)); } });
      });
      ctx.button('התחל מחדש', function () { vals = cfg.start.slice(); update(false); }, { id: 'resetBars' + cfg.id, ghost: true });
      update(false);
    };
  }
  function countCheck(v) {
    var total = sum(v);
    if (v.join() === COUNTS.join()) return { ok: true, text: 'נכון: ' + m('8 + 6 + 2 + 4 = 20') + '. כל תשובה נספרה פעם אחת, וסך הנתונים ' + m('20') + '.' };
    if (total !== 20) return { ok: false, text: 'הסכום עכשיו ' + m(String(total)) + ', אבל יש ' + m('20') + ' תשובות. ספור כל תשובה פעם אחת.' };
    return { ok: false, text: 'הסכום ' + m('20') + ' נכון, אבל לפחות קטגוריה אחת אינה נכונה. ספור שוב כל סוג חיה ברשימה.' };
  }
  function pctCheck(v) {
    var total = sum(v), i;
    if (v.join() === PCTS.join()) return { ok: true, text: 'נכון: ' + m('40% + 30% + 10% + 20% = 100%') + '. כל אחוז הוא השכיחות חלקי ' + m('20') + ' כפול ' + m('100') + '.' };
    if (v.join() === '25,25,25,25') return { ok: false, text: 'חילקת במספר הקטגוריות, ' + m('100 ÷ 4 = 25') + '. את השכיחות מחלקים בסך כל הנתונים ' + m('20') + ', לא ב־' + m('4') + '.' };
    for (i = 0; i < 4; i++) {
      if (v[i] === COUNTS[i]) return { ok: false, text: 'הערך ' + m(String(v[i])) + ' הוא השכיחות, לא האחוז. חשב ' + m(COUNTS[i] + ' ÷ 20 × 100') + '.' };
    }
    for (i = 0; i < 4; i++) {
      if (v[i] !== PCTS[i]) return { ok: false, text: 'בדוק את ' + NAMES[i] + ': ' + m(COUNTS[i] + ' ÷ 20') + ' כפול ' + m('100') + '. הסכום עכשיו ' + m(total + '%') + ' ובסוף חייב להיות ' + m('100%') + '.' };
    }
    return { ok: false, text: 'בדוק שוב את הערכים.' };
  }

  function dataLine() {
    var seq = SEQ.split('').map(function (ch) { return ICON[ch]; }).join(' ');
    return '<div aria-label="עשרים תשובות: שמונה כלבים, שש חתולים, שני ציפורים וארבעה דגים" style="text-align:center;font-size:22px;line-height:1.5;margin-bottom:8px" dir="ltr">' + seq + '</div>';
  }

  function sampleScene(ctx) {
    var pick = -1, reasons = [-1, -1], solvedOnce = false;
    var CARDS = ['נשאלו רק חברי חוג הכדורגל', 'נשאלו רק תלמידים שקונים בקפיטריה', 'נשאלו תלמידים שנבחרו באקראי מכל הכיתות'];
    var REASONS = ['קבוצה אחת עם תחומי עניין משותפים', 'מי שלא קונה בקפיטריה לא נשאל'];
    var SETS = [[[0, 1, 2, 3, 4, 5, 6, 7], [], [], []], [[0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]], [[1, 6], [3, 8], [0, 5], [4, 9]]];
    ctx.draw('<g id="dots"></g>' + hebSvg(201, 215, 'נקודה מלאה: נשאל. נקודה ריקה: לא נשאל'));
    var html = '<div style="display:flex;flex-direction:column;gap:8px">';
    CARDS.forEach(function (label, i) { html += '<button type="button" id="smp' + i + '" aria-pressed="false" style="' + chipStyle() + '">' + label + '</button>'; });
    html += '</div><div style="margin-top:10px;text-align:center"><b>למה שני המדגמים הראשונים אינם מייצגים?</b></div>';
    [0, 1].forEach(function (c) {
      html += '<div style="margin-top:6px"><div style="font-size:13px;font-weight:700">' + (c ? 'קפיטריה' : 'חוג כדורגל') + '</div><div style="display:flex;flex-wrap:wrap;gap:6px">';
      REASONS.forEach(function (r, k) { html += '<button type="button" id="rs' + c + k + '" aria-pressed="false" style="' + chipStyle() + '">' + r + '</button>'; });
      html += '</div></div>';
    });
    var box = ctx.extra(html);
    ctx.register('sampleControls', box);
    function paint() {
      var out = '';
      for (var b = 0; b < 4; b++) {
        var x0 = 40 + b * 88;
        out += hebSvg(x0 + 13, 52, 'ח׳' + (b + 1));
        for (var k = 0; k < 10; k++) {
          var on = pick >= 0 && SETS[pick][b].indexOf(k) >= 0;
          out += '<circle cx="' + (x0 + (k % 2) * 26) + '" cy="' + (78 + Math.floor(k / 2) * 26) + '" r="9" fill="' + (on ? PAL.main : '#fff') + '" stroke="' + PAL.dark + '" stroke-width="2"/>';
        }
      }
      ctx.el('dots').innerHTML = out;
    }
    function update(acted) {
      paint();
      CARDS.forEach(function (_, i) { setPressed(box.querySelector('#smp' + i), pick === i); });
      [0, 1].forEach(function (c) { [0, 1].forEach(function (k) { setPressed(box.querySelector('#rs' + c + k), reasons[c] === k); }); });
      if (pick < 0) { ctx.note('בית הספר שואל מה תלמידי כל השכבה אוהבים לאכול. בחר איזה מדגם מייצג את כולם.'); return; }
      if (pick === 0) { ctx.note('חוג כדורגל הוא קבוצה אחת, ותחומי העניין והארוחות שלה עשויים להיות שונים משל כל השכבה. בחר שוב.'); return; }
      if (pick === 1) { ctx.note('מי שלא קונה בקפיטריה לא נשאל, ולכן התשובות אינן מייצגות את כולם. בחר שוב.'); return; }
      if (reasons[0] === 1) { ctx.note('בחוג כדורגל הבעיה אינה הקפיטריה: כולם קבוצה אחת עם תחומי עניין משותפים.'); return; }
      if (reasons[1] === 0) { ctx.note('בקפיטריה הבעיה אחרת: מי שאינו קונה שם לא נשאל כלל.'); return; }
      if (reasons[0] !== 0 || reasons[1] !== 1) { ctx.note('נכון, מדגם אקראי מכל הכיתות. עכשיו הסבר בכפתורים למה שני האחרים אינם מייצגים.'); return; }
      ctx.note('מצוין: מדגם מייצג נבחר באקראי מכל השכבה, ולכן כל תלמיד יכול להיכנס אליו.', 'good');
      if (acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
    }
    CARDS.forEach(function (_, i) { box.querySelector('#smp' + i).addEventListener('click', function () { pick = i; ctx.sfx('click'); update(true); }); });
    [0, 1].forEach(function (c) {
      [0, 1].forEach(function (k) { box.querySelector('#rs' + c + k).addEventListener('click', function () { reasons[c] = k; ctx.sfx('click'); update(true); }); });
    });
    update(false);
  }

  function pictogramScene(ctx) {
    var v = 0, solvedOnce = false, out = hebSvg(201, 24, 'כל סמל מייצג') + '<circle cx="165" cy="48" r="12" fill="' + PAL.main + '"/>' + mathSvg('', 205, 54, '= 4', PAL.dark, 17) + hebSvg(255, 54, 'תלמידים') + hebSvg(201, 100, 'כלבים בכיתה');
    [90, 150, 210].forEach(function (x) { out += '<circle cx="' + x + '" cy="145" r="24" fill="' + PAL.main + '"/>'; });
    out += '<path d="M270,121 A24,24 0 0 0 270,169 Z" fill="' + PAL.main + '"/><path d="M270,121 A24,24 0 0 1 270,169" fill="none" stroke="' + PAL.main + '" stroke-width="2" stroke-dasharray="4 3"/>';
    ctx.draw(out);
    var box = ctx.extra('<div style="text-align:center"><b>כמה תלמידים בשורה?</b></div>' + ctlHtml('pv', 'מספר התלמידים בשורה'));
    ctx.register('pictoControls', box);
    function update(acted) {
      paintCtl(box, 'pv', String(v), v);
      if (v === 14) {
        ctx.note('נכון: ' + m('3.5 × 4 = 14') + '. שלושה סמלים שלמים הם ' + m('12') + ' וחצי סמל הוא ' + m('2') + '.', 'good');
        if (acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (v === 3 || v === 4) { ctx.note('ספרת סמלים. כל סמל שווה ' + m('4') + ' תלמידים, ולכן כופלים.'); }
      else if (v === 12) { ctx.note('חצי הסמל לא נספר. חצי מ־' + m('4') + ' הוא ' + m('2') + '.'); }
      else if (v === 16) { ctx.note('החצי נספר כסמל שלם. חצי סמל הוא ' + m('2') + ' תלמידים, לא ' + m('4') + '.'); }
      else if (v === 0) { ctx.note('ספור שלושה סמלים וחצי, וכל סמל שווה ' + m('4') + '. הגדל בכפתור ' + m('+') + ' או בחיצים.'); }
      else { ctx.note('חשב ' + m('3.5 × 4') + '. ' + m('3.5') + ' סמלים, וכל סמל ' + m('4') + ' תלמידים.'); }
    }
    wireCtl(box, 'pv', 1, function (d) { v = clamp(v + d, 0, 30); ctx.sfx('tick'); update(true); });
    update(false);
  }

  function fractionScene(ctx) {
    var nums = COUNTS.slice(), dens = [20, 20, 20, 20], solvedOnce = false, html = '';
    NAMES.forEach(function (name, i) {
      html += '<div style="border:1.5px solid ' + PAL.line + ';border-radius:12px;padding:6px 8px;margin-bottom:8px"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b>' + name + '</b>'
        + '<span id="fr' + i + '" dir="ltr"></span>' + '<span class="math" dir="ltr">' + PCTS[i] + '%</span></div>'
        + '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"><div style="text-align:center"><div style="font-size:12px">מונה</div>' + ctlHtml('n' + i, 'מונה של ' + name) + '</div>'
        + '<div style="text-align:center"><div style="font-size:12px">מכנה</div>' + ctlHtml('d' + i, 'מכנה של ' + name) + '</div></div></div>';
    });
    ctx.draw(hebSvg(201, 40, 'שכיחות יחסית: שבר מצומצם לצד אחוזים') + mathSvg('', 201, 100, '8 ÷ 20 = 2 ÷ 5 = 40%', PAL.dark, 24)
      + hebSvg(201, 150, 'מצמצמים כשמחלקים מונה ומכנה באותו מספר'));
    var box = ctx.extra(html);
    ctx.register('fractionControls', box);
    function good(i) { return nums[i] * 20 === COUNTS[i] * dens[i] && gcd(nums[i], dens[i]) === 1; }
    function update(acted) {
      var i, hint = '';
      for (i = 0; i < 4; i++) {
        box.querySelector('#fr' + i).innerHTML = frac(nums[i], dens[i]);
        paintCtl(box, 'n' + i, String(nums[i]), nums[i]); paintCtl(box, 'd' + i, String(dens[i]), dens[i]);
      }
      var all = [0, 1, 2, 3].every(good);
      if (all) {
        ctx.note('נכון: ' + m('2 ÷ 5 = 40%') + ', ' + m('3 ÷ 10 = 30%') + ', ' + m('1 ÷ 10 = 10%') + ', ' + m('1 ÷ 5 = 20%') + '. הסכום ' + m('100%') + ' והשברים נותנים ' + m('1') + ' שלם.', 'good');
        if (acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
        return;
      }
      for (i = 0; i < 4; i++) {
        if (good(i)) continue;
        if (nums[i] * 20 !== COUNTS[i] * dens[i]) hint = 'השבר של ' + NAMES[i] + ' אינו שווה ל־' + m(COUNTS[i] + ' ÷ 20') + '. מחלקים מונה ומכנה באותו מספר.';
        else hint = 'השבר של ' + NAMES[i] + ' שווה לערך הנכון אבל אפשר לצמצם עוד. חלק מונה ומכנה במחלק משותף.';
        break;
      }
      ctx.note(hint);
    }
    NAMES.forEach(function (_, i) {
      wireCtl(box, 'n' + i, 1, function (d) { nums[i] = clamp(nums[i] + d, 1, 20); ctx.sfx('tick'); update(true); });
      wireCtl(box, 'd' + i, 1, function (d) { dens[i] = clamp(dens[i] + d, 1, 20); ctx.sfx('tick'); update(true); });
    });
    ctx.button('התחל מחדש', function () { nums = COUNTS.slice(); dens = [20, 20, 20, 20]; update(false); }, { id: 'resetFractions', ghost: true });
    update(false);
  }

  function axisScene(ctx) {
    var s = 0, visited = false, solvedOnce = false, base = 225, H = 180;
    ctx.draw('<g id="dyn"></g><line x1="372" y1="115" x2="372" y2="205" stroke="' + PAL.line + '" stroke-width="4" stroke-linecap="round"/>'
      + '<g id="axH" tabindex="0" role="slider" aria-label="תחילת הציר; חיצים מזיזים בעשר" aria-valuemin="0" aria-valuemax="30" aria-valuenow="0" style="cursor:grab">'
      + '<rect x="-28" y="-28" width="56" height="56" rx="10" fill="transparent"/><circle r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>');
    var box = ctx.extra('<div style="text-align:center"><b>תחילת הציר</b></div>' + ctlHtml('as', 'תחילת הציר') + stripHtml([['גובה ב׳ ביחס לא׳', 'ratio']]));
    ctx.register('axisControls', box);
    function ypos(v) { return base - (v - s) / (60 - s) * H; }
    function update(acted) {
      var out = '<line x1="60" y1="45" x2="60" y2="' + base + '" stroke="' + PAL.ink + '" stroke-width="2"/><line x1="60" y1="' + base + '" x2="340" y2="' + base + '" stroke="' + PAL.ink + '" stroke-width="2"/>';
      for (var t = s; t <= 60; t += 10) out += '<line x1="55" y1="' + ypos(t) + '" x2="340" y2="' + ypos(t) + '" stroke="' + PAL.line + '" stroke-dasharray="3 4"/>' + mathSvg('', 36, ypos(t) + 5, String(t), PAL.ink, 13);
      [[150, 40, 'כיתה א׳'], [270, 50, 'כיתה ב׳']].forEach(function (b) {
        var y = ypos(b[1]);
        out += '<rect x="' + (b[0] - 35) + '" y="' + y + '" width="70" height="' + (base - y) + '" rx="4" fill="' + PAL.line + '" stroke="' + PAL.dark + '" stroke-width="1.5"/>' + mathSvg('', b[0], y - 8, String(b[1]), PAL.dark, 15) + hebSvg(b[0], base + 24, b[2]);
      });
      ctx.el('dyn').innerHTML = out;
      var hy = 205 - s * 3, ratio = Math.round((50 - s) / (40 - s) * 100) / 100;
      ctx.el('axH').setAttribute('transform', 'translate(372 ' + hy + ')'); ctx.el('axH').setAttribute('aria-valuenow', s);
      paintCtl(box, 'as', String(s), s);
      box.querySelector('#ratio').textContent = String(ratio);
      if (s === 30) {
        visited = true;
        ctx.note('כשהציר מתחיל ב־' + m('30') + ' העמודה של ב׳ נראית פי ' + m('2') + ' מא׳: ' + m('20 : 10') + '. אבל המספרים הם ' + m('50') + ' מול ' + m('40') + '. החזר את הציר לאפס.');
      } else if (s === 0 && visited) {
        ctx.note('בציר שמתחיל ב־' + m('0') + ' היחס האמיתי נראה: ' + m('50 ÷ 40 = 1.25') + '. ציר קטום מגזים בהבדלים.', 'good');
        if (acted && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.solved(); }
      } else if (s === 0) { ctx.note('הציר מתחיל ב־' + m('0') + '. הרם את תחילת הציר עד ' + m('30') + ' וראה מה קורה להבדל בין העמודות.'); }
      else { ctx.note('הציר מתחיל ב־' + m(String(s)) + ' והיחס הנראה ' + m(String(ratio)) + '. המשך להרים עד ' + m('30') + '.'); }
    }
    function setS(v) { s = clamp(Math.round(v / 10) * 10, 0, 30); ctx.sfx('tick'); update(true); }
    wireCtl(box, 'as', 10, function (d) { setS(s + d); });
    ctx.el('axH').addEventListener('keydown', function (event) {
      var d = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10, PageUp: 10, PageDown: -10 }[event.key];
      if (d) { event.preventDefault(); setS(s + d); }
    });
    ctx.drag(ctx.el('axH'), { move: function (x, y) { setS((205 - y) / 3); } });
    ctx.button('התחל מחדש', function () { s = 0; visited = false; update(false); }, { id: 'resetAxis', ghost: true });
    update(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'סקר מייצג ושכיחות יחסית', sub: 'סופרים נתונים, בודקים מי נשאל, ומחשבים כמה מכלל הנתונים בכל קטגוריה.',
      tip: 'שלום, אני אליהו. שכיחות היא כמה פעמים הנתון מופיע. בכל שלב אפשר לפעול בגרירה, בכפתורי המסך או במקלדת.',
      emoji: '📊', eq: m('9 ÷ 24 = 3 ÷ 8 = 37.5%'),
      note: 'סקר מייצג, ספירה נכונה, מכנה של סך הנתונים ושבר מצומצם: ' + m('9') + ' מתוך ' + m('24') + ' הם שלוש שמיניות, כלומר ' + m('37.5%') + '.',
      cue: 'מוכן לספור ולחשב?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'סופרים את השכיחויות', sub: 'ספור כל סוג חיה ב־' + m('20') + ' התשובות. הזז את הידית בגרירה, בכפתורי ' + m('+') + ' ו־' + m('−') + ', או בחיצים במקלדת.',
      tip: 'ספור כל תשובה פעם אחת. הסכום של כל השכיחויות הוא סך הנתונים.',
      aspect: [WIDTH, 250], alt: 'ארבע עמודות: כלב, חתול, ציפור ודג, עם ידית בראש כל עמודה להזזה כדי להציג את מספר התשובות של כל חיה',
      cue: 'ספור וקבע ארבע שכיחויות שסכומן עשרים', cueDone: 'ספרת נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'barControls', text: 'ספר קודם רק כלבים, ואחר כך כל חיה אחרת. בסוף הסכום חייב להיות עשרים.' },
      setup: barsScene({ id: 'A', title: 'כמה תשובות לכל חיה?', what: 'מספר התשובות', max: 12, suffix: '', start: [0, 0, 0, 0], check: countCheck, pre: dataLine() })
    },
    {
      mode: 'scene', tA: 'מי נשאל?', sub: 'בחר איזה מדגם מייצג את כל השכבה, ואז הסבר את הטעות בשניים האחרים. הכול בכפתורים ובמקלדת: Tab ואחריו Enter או Space.',
      tip: 'מדגם מייצג נבחר באקראי מכל השכבה. קבוצה אחת בלבד יכולה להטות את התוצאה.',
      aspect: [WIDTH, 230], alt: 'ארבעה בלוקים של עשר נקודות, כל בלוק כיתה אחת; הנקודות המלאות הן התלמידים שנשאלו בכל מדגם',
      cue: 'בחר מדגם מייצג והסבר את שני האחרים', cueDone: 'המדגם נבחר וההסברים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'sampleControls', text: 'חשוב: האם כל תלמיד בשכבה יכול להיכנס למדגם הזה?' }, setup: sampleScene
    },
    {
      mode: 'quiz', tA: 'מדגם מייצג', sub: 'בית ספר רוצה לדעת איזה מזון תלמידי השכבה מעדיפים. מי נשאל כדי שהמסקנה תייצג את כולם?',
      tip: 'חפש את המדגם שבו לכל תלמיד בשכבה יש סיכוי להיכנס.', btn: 'המשך ←', win: 'נכון. מדגם אקראי מכל השכבה מייצג.', wrongSay: 'בדוק מי נשאר מחוץ למדגם.',
      opts: [
        { t: 'תלמידים שנבחרו באקראי מכל הכיתות', c: true, f: 'נכון: בחירה אקראית מכל הכיתות נותנת לכל תלמיד סיכוי להיכנס, ולכן המדגם מייצג את השכבה.' },
        { t: 'נשאלו רק חברי חוג הכדורגל', f: 'חבורת הכדורגל אינה מייצגת את כל השכבה. תחומי העניין והארוחות שלהם עשויים להיות שונים.' },
        { t: 'נשאלו רק תלמידים שקונים בקפיטריה', f: 'תלמידים שאינם קונים שם לא נשאלו, ולכן התשובות לא מייצגות את כולם.' },
        { t: 'נשאלו רק החברים הקרובים של המורה', f: 'גם מדגם נוח אינו מתאים. הוא עלול להתכוון לקבוצה אחת ולהטות את המסקנה.' }
      ], hints: ['המסקנה נוגעת לכל תלמידי השכבה.', 'מדגם מייצג לא מגיע מקבוצה אחת בלבד.', 'חפש את הבחירה האקראית מכל הכיתות.']
    },
    {
      mode: 'scene', tA: 'קוראים פיקטוגרמה', sub: 'כל סמל שווה ' + m('4') + ' תלמידים. קבע בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים כמה תלמידים בשורה.',
      tip: 'חצי סמל הוא חצי מהערך של סמל שלם. שלושה סמלים וחצי כפול ארבעה.',
      aspect: [WIDTH, 200], alt: 'שורת פיקטוגרמה: שלושה עיגולים שלמים ועוד חצי עיגול, כשכל עיגול מייצג ארבעה תלמידים',
      cue: 'חשב כמה תלמידים בשורה', cueDone: 'קראת נכון את הפיקטוגרמה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pictoControls', text: 'שלושה סמלים וחצי, וכל סמל שווה ארבעה.' }, setup: pictogramScene
    },
    {
      mode: 'scene', tA: 'שכיחות יחסית באחוזים', sub: 'מחלקים כל שכיחות בסך הנתונים ' + m('20') + ' ומכפילים ב־' + m('100') + '. הזז את הידיות בגרירה, בכפתורים או בחיצים; PageUp ו־PageDown משנים בעשר.',
      tip: 'המכנה הוא כל הנתונים, עשרים, ולא מספר הקטגוריות. הסכום של כל האחוזים הוא מאה.',
      aspect: [WIDTH, 250], alt: 'ארבע עמודות של אחוזים לכלב, חתול, ציפור ודג, עם ידית בראש כל עמודה להזזה בין אפס למאה אחוז',
      cue: 'קבע ארבעה אחוזים שסכומם מאה', cueDone: 'האחוזים נכונים והסכום מאה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'barControls', text: 'שמונה מתוך עשרים. חלק בעשרים ואל תחלק בארבע.' },
      setup: barsScene({ id: 'B', title: 'מה השכיחות היחסית של כל חיה?', what: 'האחוז', max: 100, suffix: '%', start: [0, 0, 0, 0], check: pctCheck, pre: '<div class="sceneStrip" style="margin-bottom:8px"><b>השכיחויות</b><span class="math" dir="ltr">8, 6, 2, 4</span></div>' })
    },
    {
      mode: 'scene', tA: 'שבר מצומצם ואחוז', sub: 'כתוב כל שכיחות יחסית כשבר מצומצם. שנה מונה ומכנה בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים במקלדת.',
      tip: 'שבר מצומצם הוא שבר שאי אפשר לחלק בו עוד מונה ומכנה באותו מספר. הוא שווה לאותו אחוז.',
      aspect: [WIDTH, 170], alt: 'דוגמה: שמונה חלקי עשרים שווה שני חמישים שווה ארבעים אחוז, ומתחתיה ארבע שורות שבר להשלמה',
      cue: 'צמצם את ארבעת השברים', cueDone: 'כל השברים מצומצמים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'fractionControls', text: 'חפש מספר שמחלק גם את המונה וגם את המכנה.' }, setup: fractionScene
    },
    {
      mode: 'quiz', tA: 'חלוקה במכנה הנכון', sub: 'מתוך ' + m('24') + ' תלמידים, ' + m('9') + ' הגיעו ברגל. מהי השכיחות היחסית של ברגל כשבר מצומצם?',
      tip: 'המכנה הוא מספר כל התלמידים, ואז מצמצמים.', btn: 'המשך ←', win: 'נכון. תשע מתוך עשרים וארבע הן שלוש שמיניות.', wrongSay: 'בדוק מה המכנה: כלל הנתונים.',
      opts: [
        { t: 'שלוש שמיניות', c: true, f: 'נכון: ' + m('9 ÷ 24 = 3 ÷ 8') + ', כלומר ' + m('37.5%') + '.' },
        { t: 'תשעה רבעים', f: 'חילקת בארבע דרכי ההגעה. המכנה חייב להיות ' + m('24') + ', מספר כל התלמידים.' },
        { t: 'שלוש חמישיות', f: 'חילקת בחמישה עשר, התלמידים שלא הלכו ברגל: ' + m('9 ÷ 15 = 3 ÷ 5') + '. הם חלק משלים, לא כלל הנתונים.' },
        { t: 'עשרים וארבע תשיעיות', f: 'הפכת את השבר. שכיחות יחסית היא חלק מהכול, לא הכול מחלק ממנו.' }
      ], hints: ['שכיחות יחסית היא חלק מכלל הנתונים.', 'כלל הנתונים הוא ' + m('24') + '.', 'צמצם את ' + m('9 ÷ 24') + ' בשלוש.']
    },
    {
      mode: 'quiz', tA: 'כשהמכנה משתנה', sub: 'בכיתה א׳ ' + m('6') + ' מתוך ' + m('20') + ' בחרו בספורט, ובכיתה ב׳ גם ' + m('6') + ' מתוך ' + m('30') + '. איזה אחוז בכיתה ב׳?',
      tip: 'אותה שכיחות עם מכנה גדול יותר נותנת שכיחות יחסית קטנה יותר.', btn: 'המשך ←', win: 'נכון. המכנה השתנה, ולכן גם האחוז.', wrongSay: 'שים לב לסך התלמידים בכיתה ב׳.',
      opts: [
        { t: '20%', c: true, f: 'נכון: ' + m('6 ÷ 30 = 1 ÷ 5 = 20%') + '. מכנה גדול יותר מקטין את השכיחות היחסית.' },
        { t: '30%', f: 'זה האחוז של ' + m('6') + ' מתוך ' + m('20') + '. בכיתה ב׳ המכנה ' + m('30') + ', ולכן גם האחוז השתנה.' },
        { t: '60%', f: 'חילקת בעשר, ההפרש בין ' + m('30') + ' ל־' + m('20') + '. יש לחלק בסך הכול ' + m('30') + '.' },
        { t: '6%', f: 'כתבת את השכיחות כאילו היא אחוז. לאחוז מחלקים בסך הכול ומכפילים ב־' + m('100') + '.' }
      ], hints: ['אותו מספר שבחרו, אבל סך אחר.', 'כתוב ' + m('6 ÷ 30') + ' בשבר מצומצם.', 'שווה ל־' + m('1 ÷ 5') + '. כמה אחוז זה?']
    },
    {
      mode: 'scene', tA: 'ציר שלא מתחיל באפס', sub: 'הרם את תחילת הציר עד ' + m('30') + ' בגרירה, בכפתורי ' + m('+') + ' ו־' + m('−') + ' או בחיצים, ואז החזר לאפס.',
      tip: 'ציר שלא מתחיל באפס עלול לעשות הבדל קטן להיראות גדול. תמיד בדוק את המספרים.',
      aspect: [WIDTH, 270], alt: 'שתי עמודות, כיתה א׳ בגובה ארבעים וכיתה ב׳ בגובה חמישים, וידית בצד ימין שמזיזה את תחילת הציר בין אפס לשלושים',
      cue: 'הרם את הציר עד שלושים והחזר לאפס', cueDone: 'ראית איך ציר קטום מגזים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'axisControls', text: 'הרם את הציר ל־30 וראה את היחס בין העמודות. אחר כך החזר לאפס.' }, setup: axisScene
    },
    {
      mode: 'quiz', tA: 'קוראים עוגה', sub: 'בדיאגרמת עוגה של ' + m('80') + ' תלמידים, גזרת הכדורסל היא ' + m('25%') + '. כמה תלמידים בחרו כדורסל?',
      tip: 'אחוז הוא חלק מהכל. מצא את החלק מתוך כל ה־' + m('80') + '.', btn: 'לסיכום ←', win: 'נכון. רבע מהקבוצה.', wrongSay: 'רבע מהקבוצה קטן מהקבוצה כולה.',
      opts: [
        { t: '20', c: true, f: 'נכון: ' + m('25 ÷ 100 × 80 = 1 ÷ 4 × 80 = 20') + '.' },
        { t: '25', f: 'העתקת את האחוז כאילו הוא מספר התלמידים. ' + m('25%') + ' הוא חלק מ־' + m('80') + '.' },
        { t: '55', f: 'חיסרת ' + m('25') + ' מ־' + m('80') + '. חיסור אינו מתאים לחישוב חלק מהכל.' },
        { t: '320', f: 'הכפלת ' + m('80') + ' ב־' + m('4') + ' במקום לחלק. רבע מהקבוצה קטן מהקבוצה.' }
      ], hints: ['כמה שבר רבע מהכל?', m('25%') + ' שווה ל־' + m('1 ÷ 4') + '.', 'חלק ' + m('80') + ' בארבע.']
    },
    {
      mode: 'finish', tA: 'סיימת: שכיחות יחסית', sub: 'ספירה, סך הנתונים, אחוזים ושבר מצומצם.',
      tip: 'כל הכבוד. לפני שמסיקים מסקנה, בדוק מי נשאל, מה המכנה, ושהסכום הוא מאה אחוז.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'ספרת כל תשובה פעם אחת, חילקת בסך כל הנתונים, בדקת שהסכום ' + m('100%') + ' וצמצמת את השבר.',
      formula: 'שכיחות יחסית היא השכיחות חלקי סך הנתונים. ' + m('9 ÷ 24 = 3 ÷ 8 = 37.5%')
    }
  ];

  var BONUS = [
    { n: 24, c: [9, 7, 5, 3], k: ['ברגל', 'באוטובוס', 'ברכב', 'באופניים'] },
    { n: 60, c: [15, 21, 12, 12], k: ['כדורגל', 'שחייה', 'ריקוד', 'ציור'] },
    { n: 20, c: [8, 6, 2, 4], k: ['כלב', 'חתול', 'ציפור', 'דג'] },
    { n: 25, c: [10, 5, 5, 5], k: ['פיצה', 'פסטה', 'סלט', 'שניצל'] },
    { n: 40, c: [18, 10, 8, 4], k: ['כחול', 'ירוק', 'אדום', 'צהוב'] },
    { n: 50, c: [20, 15, 10, 5], k: ['מתמטיקה', 'ספורט', 'אמנות', 'מוזיקה'] }
  ];

  window.NoamGame.boot({
    slug: 'data-collection-relative-frequency-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 3, name: 'מדגם מייצג', math: '' },
      { step: 7, name: 'שבר מצומצם של שכיחות יחסית', math: '9 ÷ 24 = 3 ÷ 8' },
      { step: 8, name: 'מכנה משתנה', math: '6 ÷ 30 = 20%' },
      { step: 10, name: 'קריאת עוגה', math: '25% × 80 = 20' }
    ],
    bonus: {
      label: 'מכונת שכיחות יחסית', closeLabel: 'סגור את המכונה', hint: 'בחר קבוצה וחשב שכיחות יחסית כשבר מצומצם ובאחוזים.',
      setup: function (box, ctx) {
        var set = BONUS[0], idx = 0, num = 1, den = 1, pct = 0, last = -1;
        box.innerHTML = '<div class="bTitle">מכונת שכיחות יחסית</div><div class="bSub" data-q></div>'
          + '<div class="bChip" data-d dir="ltr" style="font-size:18px;max-width:100%;white-space:normal"></div>'
          + '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"><div style="text-align:center"><div style="font-size:12px">מונה</div>' + ctlHtml('bn', 'מונה')
          + '</div><div style="text-align:center"><div style="font-size:12px">מכנה</div>' + ctlHtml('bd', 'מכנה')
          + '</div><div data-pbox style="text-align:center"><div style="font-size:12px">אחוז</div>' + ctlHtml('bp', 'אחוז') + '</div></div>'
          + '<div class="bOk" data-note hidden role="status"></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button> <button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">תרגיל חדש ↻</button>';
        function show(text, good) { var n = box.querySelector('[data-note]'); n.hidden = false; n.style.color = good ? PAL.good : '#b91c1c'; n.innerHTML = text; }
        function paintAll() {
          paintCtl(box, 'bn', String(num), num); paintCtl(box, 'bd', String(den), den); paintCtl(box, 'bp', pct + '%', pct);
        }
        function roll() {
          set = BONUS[Math.floor(Math.random() * BONUS.length)];
          do { idx = Math.floor(Math.random() * 4); } while (set.c[idx] === last && Math.random() < 0.7);
          last = set.c[idx]; num = 1; den = 1; pct = 0;
          var whole = Number.isInteger(set.c[idx] * 100 / set.n);
          box.querySelector('[data-q]').innerHTML = 'בסקר של ' + bdi(String(set.n)) + ' תלמידים, ' + bdi(String(set.c[idx])) + ' בחרו ' + set.k[idx] + '. מהי השכיחות היחסית כשבר מצומצם' + (whole ? ' ובאחוזים?' : '? האחוז אינו שלם, לכן רק שבר.');
          box.querySelector('[data-d]').textContent = set.c.join(' , ') + '  |  ' + set.c.join(' + ') + ' = ' + set.n;
          box.querySelector('[data-pbox]').hidden = !whole;
          box.querySelector('[data-note]').hidden = true; paintAll();
        }
        function check() {
          var c = set.c[idx], p = c * 100 / set.n, whole = Number.isInteger(p), g = gcd(c, set.n), rn = c / g, rd = set.n / g;
          var fracOk = num === rn && den === rd;
          if (fracOk && (!whole || pct === p)) { ctx.sfx('correct'); show('נכון! ' + bdi(c + ' ÷ ' + set.n + ' = ' + rn + ' ÷ ' + rd + (whole ? ' = ' + p + '%' : ' = ' + p + '%')), true); return; }
          ctx.sfx('error');
          if (den === set.c.length) show('המכנה אינו מספר הקטגוריות. המכנה הוא סך הנתונים ' + bdi(String(set.n)) + '.');
          else if (den === set.n && num === c && g > 1) show('השבר נכון אבל אפשר לצמצם: חלק מונה ומכנה ב־' + bdi(String(g)) + '.');
          else if (num * set.n === c * den && !fracOk) show('השבר שווה לערך הנכון, אבל אינו מצומצם עד הסוף.');
          else if (!fracOk) show('בדוק: מונה ' + bdi(String(c)) + ' ומכנה ' + bdi(String(set.n)) + ', ואז צמצם.');
          else show('השבר נכון. האחוז הוא ' + bdi(c + ' ÷ ' + set.n + ' × 100') + '.');
        }
        wireCtl(box, 'bn', 1, function (d) { num = clamp(num + d, 1, 60); box.querySelector('[data-note]').hidden = true; paintAll(); });
        wireCtl(box, 'bd', 1, function (d) { den = clamp(den + d, 1, 60); box.querySelector('[data-note]').hidden = true; paintAll(); });
        wireCtl(box, 'bp', 1, function (d) { pct = clamp(pct + d, 0, 100); box.querySelector('[data-note]').hidden = true; paintAll(); });
        box.querySelector('[data-check]').addEventListener('click', check);
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
