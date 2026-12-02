/**
 * שני מקורות מידע — השוואת מקורות, בדיקת צירים, ממוצע מאוחד וממוצע חסר.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var GOOD = '#1d7a46', BAD = '#b91c1c', MUTED = '#475569', WARM = '#b45309';
  var W = 402, H = 230;
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'];
  function num(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function tx(x, y, value, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" font-weight="700" fill="' + (color || INK) + '" text-anchor="' + (anchor || 'middle') + '">' + value + '</text>';
  }
  function th(x, y, value, size, color, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="'
      + (size || 12) + '" font-weight="700" fill="' + (color || MUTED) + '" text-anchor="' + (anchor || 'middle') + '">' + value + '</text>';
  }
  var BTN = 'min-width:44px;min-height:44px;';

  /* Scene 1: a difference for each day, then a claim about the two sources. */
  function diffScene(ctx) {
    var cam = [23, 18, 30, 25, 19], vol = [27, 20, 29, 31, 23];
    var d = [0, 0, 0, 0, 0], verified = false, done = false;
    function xFor(i) { return 310 - i * 64; }
    function redraw() {
      var svg = '<rect x="8" y="10" width="386" height="210" rx="14" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>'
        + th(372, 42, 'יום', 12) + th(372, 88, 'מצלמה', 12) + th(372, 128, 'מתנדבים', 12) + th(372, 180, 'הפרש', 12, WARM);
      for (var i = 0; i < 5; i += 1) {
        var col = verified ? GOOD : (d[i] !== 0 ? MAIN : MUTED);
        svg += th(xFor(i), 42, DAYS[i], 12)
          + tx(xFor(i), 90, String(cam[i]), 18, INK) + tx(xFor(i), 130, String(vol[i]), 18, INK)
          + '<line x1="20" y1="150" x2="340" y2="150" stroke="' + LINE + '" stroke-width="1"/>'
          + tx(xFor(i), 184, num(d[i]), 20, col);
      }
      ctx.draw(svg);
    }
    function setD(i, v) {
      d[i] = clamp(v, -10, 10);
      verified = false;
      var node = ctx.el('diffValue' + i);
      node.textContent = num(d[i]);
      node.setAttribute('aria-valuenow', String(d[i]));
      node.setAttribute('aria-valuetext', num(d[i]));
      redraw();
      ctx.note('הפרש של יום ' + DAYS[i] + ' מוזן: ' + m(num(d[i])) + '. ההפרש הוא מתנדבים פחות מצלמה.');
    }
    var html = '<div class="sceneStrip" style="display:grid;grid-template-columns:repeat(5,minmax(60px,1fr));gap:4px;direction:ltr">'
      + [0, 1, 2, 3, 4].map(function (k) {
        var i = 4 - k;
        return '<div style="display:flex;flex-direction:column;align-items:center;gap:2px"><b style="font-size:12px">' + DAYS[i] + '</b>'
          + '<button type="button" data-d-up="' + i + '" aria-label="הוסף 1 להפרש של יום ' + DAYS[i] + '" style="' + BTN + '">+</button>'
          + '<span id="diffValue' + i + '" role="spinbutton" tabindex="0" aria-label="הפרש של יום ' + DAYS[i] + '" aria-valuemin="-10" aria-valuemax="10" aria-valuenow="0" aria-valuetext="0"'
          + ' style="box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;font-family:Secular One,sans-serif;font-size:20px">0</span>'
          + '<button type="button" data-d-down="' + i + '" aria-label="הפחת 1 מההפרש של יום ' + DAYS[i] + '" style="' + BTN + '">−</button></div>';
      }).join('') + '</div>';
    var box = ctx.extra(html);
    box.querySelectorAll('[data-d-up],[data-d-down]').forEach(function (button) {
      button.addEventListener('click', function () {
        var up = button.hasAttribute('data-d-up');
        var i = Number(button.getAttribute(up ? 'data-d-up' : 'data-d-down'));
        setD(i, d[i] + (up ? 1 : -1));
      });
    });
    [0, 1, 2, 3, 4].forEach(function (i) {
      ctx.el('diffValue' + i).addEventListener('keydown', function (event) {
        var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
        if (!delta) return;
        event.preventDefault(); setD(i, d[i] + delta);
      });
    });
    ctx.register('diffControls', box);
    ctx.button('בדוק הפרשים', function () {
      var bad = [];
      for (var i = 0; i < 5; i += 1) if (d[i] !== vol[i] - cam[i]) bad.push(i);
      if (bad.length) {
        ctx.sfx('error');
        var j = bad[0];
        var right = vol[j] - cam[j];
        ctx.note(d[j] === -right && right !== 0
          ? 'ביום ' + DAYS[j] + ' הסימן הפוך. ההפרש הוא מתנדבים פחות מצלמה: ' + m(vol[j] + ' − ' + cam[j] + ' = ' + num(right)) + '.'
          : 'ביום ' + DAYS[j] + ' חשב מתנדבים פחות מצלמה: ' + m(vol[j] + ' − ' + cam[j]) + '. עוד ' + m(String(bad.length)) + ' ימים לבדיקה.');
        return;
      }
      verified = true; redraw(); ctx.sfx('correct');
      ctx.note('ההפרשים ' + m('4, 2, −1, 6, 4') + ' נכונים. סכום המצלמה ' + m('115') + ' וממוצע ' + m('23') + '; סכום המתנדבים ' + m('130') + ' וממוצע ' + m('26') + '. סכום ההפרשים ' + m('15') + ', וממוצעם ' + m('15 ÷ 5 = 3') + '.', 'good');
      ctx.caption('ממוצע מתנדבים פחות ממוצע מצלמה: ' + m('26 − 23 = 3'));
    }, { id: 'diffCheck', target: 'diffCheck' });
    var claims = [
      { t: 'המתנדבים גבוהים בכל יום', f: 'ביום שלישי ההפרש הוא ' + m('−1') + ': המצלמה ספרה יותר. לכן לא בכל יום.' },
      { t: 'המתנדבים גבוהים בממוצע ב־' + m('3'), ok: true },
      { t: 'המצלמה גבוהה בממוצע', f: 'הסכומים ' + m('115') + ' למצלמה ו־' + m('130') + ' למתנדבים. הממוצע של המצלמה קטן יותר.' }
    ];
    claims.forEach(function (claim, k) {
      ctx.button(claim.t, function () {
        if (!verified) { ctx.sfx('error'); ctx.note('קודם הזן ובדוק את חמשת ההפרשים; רק אחריהם אפשר לקבוע טענה.'); return; }
        if (!claim.ok) { ctx.sfx('error'); ctx.note(claim.f); return; }
        if (done) return;
        done = true; ctx.sfx('correct');
        ctx.note('נכון: לא בכל יום, אבל בממוצע המתנדבים גבוהים ב־' + m('3') + '. הפרש הממוצעים שווה לממוצע ההפרשים.', 'good');
        ctx.solved();
      }, { id: 'claim' + k, ghost: true });
    });
    ctx.caption('הפרש = מתנדבים פחות מצלמה, לכל יום בנפרד');
    ctx.note('הזן הפרש לכל יום בכפתורי הפלוס והמינוס או בחיצי המקלדת, בדוק, ואז בחר טענה.');
    redraw();
  }

  /* Scene 2: the same two bars on an axis that starts at 20, and on an axis from 0. */
  function axisScene(ctx) {
    var zero = false, done = false;
    function draw() {
      var base = zero ? 0 : 20, top = 35, yBase = 188, full = 140;
      function hFor(v) { return (v - base) / (top - base) * full; }
      var svg = '<rect x="8" y="8" width="386" height="214" rx="14" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>'
        + '<line x1="70" y1="' + yBase + '" x2="340" y2="' + yBase + '" stroke="' + INK + '" stroke-width="2.5"/>'
        + '<line x1="70" y1="40" x2="70" y2="' + yBase + '" stroke="' + INK + '" stroke-width="2"/>'
        + tx(56, yBase + 5, String(base), 14, MUTED, 'end') + tx(56, 50, String(top), 14, MUTED, 'end')
        + th(200, 26, zero ? 'הציר מתחיל ב־0' : 'הציר מתחיל ב־20', 13, zero ? GOOD : WARM);
      [[25, 130, 'מקור א׳'], [30, 250, 'מקור ב׳']].forEach(function (b) {
        var h = hFor(b[0]);
        svg += '<rect x="' + (b[1] - 30) + '" y="' + (yBase - h) + '" width="60" height="' + h + '" rx="4" fill="' + (b[0] === 25 ? MAIN : WARM) + '"/>'
          + tx(b[1], yBase - h - 6, String(b[0]), 16, INK) + th(b[1], yBase + 18, b[2], 12);
      });
      ctx.draw(svg);
      var sw = ctx.el('axisSwitch');
      sw.setAttribute('aria-checked', zero ? 'true' : 'false');
      sw.textContent = zero ? 'ציר מ־0 פועל — החזר ציר מ־20' : 'החלף ציר ל־0';
      ctx.caption(zero ? 'עמודות בגובה ' + m('25') + ' ו־' + m('30') + ' מציר אפס' : 'מעל הציר: ' + m('25 − 20 = 5') + ' מול ' + m('30 − 20 = 10'));
    }
    function toggle() {
      zero = !zero; ctx.sfx('click'); draw();
      ctx.note(zero ? 'עכשיו העמודות מתחילות ב־0, והן נראות קרובות. אפשר לבחור את היחס האמיתי.' : 'הציר מתחיל ב־20, והעמודה השנייה נראית כפולה בגובהה.');
    }
    var box = ctx.extra('<div class="sceneStrip"><button type="button" id="axisSwitch" role="switch" aria-checked="false" style="min-height:48px;min-width:44px;width:100%;font-size:16px;border:2px solid ' + LINE + ';border-radius:12px;background:#fff;color:' + INK + '">החלף ציר ל־0</button></div>');
    var sw = box.querySelector('#axisSwitch');
    sw.addEventListener('click', toggle);
    sw.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); toggle(); }
    });
    ctx.register('axisBox', box);
    var picks = [
      { t: 'ב׳ גבוה פי שניים מא׳', f: 'זה רק הגובה מעל ציר שמתחיל ב־20: ' + m('10 ÷ 5 = 2') + '. הערכים האמיתיים ' + m('30') + ' ו־' + m('25') + '.' },
      { t: 'היחס האמיתי הוא ' + m('1.2'), ok: true },
      { t: 'אין הבדל בין העמודות', f: 'יש הבדל: ' + m('30') + ' מול ' + m('25') + '. הוא קטן יותר ממה שנראה בגרף עם ציר מ־20.' }
    ];
    picks.forEach(function (p, k) {
      ctx.button(p.t, function () {
        if (!p.ok) { ctx.sfx('error'); ctx.note(p.f); return; }
        if (!zero) { ctx.sfx('error'); ctx.note('כדי לוודא את היחס, הפעל קודם את הציר מ־0 ובדוק שהגובה תואם את הערכים.'); return; }
        if (done) return;
        done = true; ctx.sfx('correct');
        ctx.note('נכון: ' + m('30 ÷ 25 = 1.2') + '. מקור ב׳ גדול ב־' + m('20%') + ' בלבד, לא פי שניים.', 'good');
        ctx.solved();
      }, { id: 'axisPick' + k, ghost: true });
    });
    ctx.note('לחץ על מתג הציר (או על חץ במקלדת) כדי לראות את אותם ערכים עם ציר מ־0, ואז בחר מסקנה.');
    draw();
  }

  /* Scene 3: slide the balance point of two groups of 4 and 6 students. */
  function balanceScene(ctx) {
    var x = 75, balanced = false, done = false;
    function px(v) { return 56 + (v - 70) * 29; }
    function nearest(sx) { return clamp(Math.round((sx - 56) / 29) + 70, 70, 80); }
    function draw() {
      var svg = '<rect x="8" y="8" width="386" height="214" rx="14" fill="#fff" stroke="' + LINE + '" stroke-width="1.5"/>'
        + '<line x1="' + px(70) + '" y1="110" x2="' + px(80) + '" y2="110" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';
      for (var v = 70; v <= 80; v += 1) svg += '<line x1="' + px(v) + '" y1="104" x2="' + px(v) + '" y2="122" stroke="' + INK + '" stroke-width="1.5"/>' + tx(px(v), 140, String(v), 12, MUTED);
      svg += '<rect x="' + (px(80) - 34) + '" y="62" width="40" height="40" rx="6" fill="' + MAIN + '"/>' + tx(px(80) - 14, 88, '×4', 15, '#fff')
        + '<rect x="' + (px(70) - 6) + '" y="42" width="60" height="60" rx="6" fill="' + WARM + '"/>' + tx(px(70) + 24, 78, '×6', 17, '#fff')
        + th(px(80) - 14, 54, 'קבוצה א׳, ממוצע 80', 11) + th(px(70) + 24, 34, 'קבוצה ב׳, ממוצע 70', 11)
        + '<g id="pivot"><polygon points="' + (px(x) - 14) + ',150 ' + (px(x) + 14) + ',150 ' + px(x) + ',114" fill="' + (x === 74 ? GOOD : INK) + '" stroke="#fff" stroke-width="2"/>'
        + tx(px(x), 176, String(x), 18, x === 74 ? GOOD : INK) + '</g>'
        + th(201, 204, 'גרור את נקודת האיזון, או השתמש בכפתורים ובחיצים', 12);
      ctx.draw(svg);
      var left = 4 * (80 - x), right = 6 * (x - 70);
      ctx.caption('משקל קבוצה א׳ כפול מרחק: ' + m('4 · (80 − ' + x + ') = ' + left) + ' · קבוצה ב׳: ' + m('6 · (' + x + ' − 70) = ' + right));
      var piv = ctx.el('pivot');
      piv.setAttribute('tabindex', '0'); piv.setAttribute('role', 'slider');
      piv.setAttribute('aria-label', 'נקודת האיזון של שתי הקבוצות');
      piv.setAttribute('aria-valuemin', '70'); piv.setAttribute('aria-valuemax', '80');
      piv.setAttribute('aria-valuenow', String(x)); piv.setAttribute('aria-valuetext', String(x));
      piv.addEventListener('keydown', function (event) {
        var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
        if (!delta) return;
        event.preventDefault(); move(x + delta);
        var again = ctx.el('pivot'); if (again) again.focus();
      });
    }
    function move(v) { x = clamp(v, 70, 80); balanced = false; draw(); }
    ctx.drag(ctx.svg, {
      start: function (sx) { move(nearest(sx)); },
      move: function (sx) { move(nearest(sx)); },
      end: function () { ctx.note('נקודת האיזון על ' + m(String(x)) + '. לחץ בדוק איזון.'); }
    });
    ctx.button('הזז שמאלה ' + m('−1'), function () { move(x - 1); ctx.note('נקודת האיזון על ' + m(String(x)) + '.'); }, { id: 'pivotLeft', ghost: true });
    ctx.button('הזז ימינה ' + m('+1'), function () { move(x + 1); ctx.note('נקודת האיזון על ' + m(String(x)) + '.'); }, { id: 'pivotRight', ghost: true });
    ctx.button('בדוק איזון', function () {
      var left = 4 * (80 - x), right = 6 * (x - 70);
      if (x === 74) {
        balanced = true; ctx.sfx('correct');
        ctx.note('מאוזן: ' + m('4 · 6 = 24') + ' בשני הצדדים. הממוצע המאוחד הוא ' + m('(4 · 80 + 6 · 70) ÷ 10 = 74') + '. עכשיו בחר מה הוא מגלה.', 'good');
        return;
      }
      ctx.sfx('error');
      if (x === 75) ctx.note('על ' + m('75') + ' הצד של קבוצה ב׳ כבד יותר: ' + m('6 · 5 = 30') + ' מול ' + m('4 · 5 = 20') + '. ' + m('75') + ' הוא ממוצע הממוצעים, והוא מתעלם מכך שקבוצה ב׳ גדולה יותר.');
      else ctx.note(x > 74 ? 'כאן ' + m('6 · (' + x + ' − 70) = ' + right) + ' גדול מ־' + m('4 · (80 − ' + x + ') = ' + left) + '. הזז שמאלה, אל הקבוצה הגדולה.' : 'כאן ' + m('4 · (80 − ' + x + ') = ' + left) + ' גדול מ־' + m('6 · (' + x + ' − 70) = ' + right) + '. הזז ימינה.');
    }, { id: 'balanceCheck', target: 'balanceCheck' });
    [
      { t: 'הממוצע המאוחד קרוב לקבוצה הגדולה', ok: true },
      { t: 'הממוצע המאוחד באמצע, ' + m('75'), f: 'באמצע יהיה רק אם הקבוצות שוות בגודלן. כאן ' + m('6') + ' תלמידים מול ' + m('4') + ', והגדולה מושכת.' },
      { t: 'הממוצע המאוחד קרוב לקבוצה הקטנה', f: 'להפך: הקבוצה הקטנה, ' + m('4') + ' תלמידים, מושכת פחות. נקודת האיזון קרובה ל־' + m('70') + ' של הקבוצה הגדולה.' }
    ].forEach(function (c, k) {
      ctx.button(c.t, function () {
        if (!c.ok) { ctx.sfx('error'); ctx.note(c.f); return; }
        if (!balanced) { ctx.sfx('error'); ctx.note('קודם מצא את נקודת האיזון ובדוק אותה.'); return; }
        if (done) return;
        done = true; ctx.sfx('correct');
        ctx.note('נכון: ' + m('74') + ' קרוב ל־' + m('70') + ', כי קבוצה ב׳ גדולה יותר.', 'good');
        ctx.solved();
      }, { id: 'balancePick' + k, ghost: true });
    });
    ctx.register('balance', ctx.svg);
    ctx.note('מצא את נקודת האיזון בין ממוצע ' + m('70') + ' של שישה תלמידים לממוצע ' + m('80') + ' של ארבעה. גרירה, כפתורים או חיצים.');
    draw();
  }

  var steps = [
    {
      mode: 'intro', tA: 'שני מקורות מידע', sub: 'מצלמה ומתנדבים ספרו את אותם פרפרים. האם המספרים זהים?',
      tip: 'שלום, אני אליהו. מצלמה ומתנדבים ספרו פרפרים באותם חמישה ימים. האם המספרים זהים? נבדוק.',
      emoji: '🦋', eq: 'הפרש · ציר · שכיחות יחסית · ממוצע מאוחד',
      note: 'קוראים כל מקור בנפרד ואחר כך משווים יום מול יום. בסצנות אפשר לפעול בכפתורים או במקלדת; רק במאזנת אפשר גם לגרור.',
      cue: 'מוכן להשוות מקורות?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'הפרש וממוצע של שני מקורות',
      sub: 'ספירת מצלמה ומתנדבים לחמישה ימים. חשב הפרש לכל יום, ואז קבע מי גבוה יותר.',
      tip: 'ההפרש הוא מתנדבים פחות מצלמה. כך משווים יום מול יום, ואחר כך את הממוצעים.',
      cue: 'הזן חמישה הפרשים ובחר טענה', cueDone: 'ההפרשים והטענה נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'טבלה של חמישה ימים: ספירת מצלמה, ספירת מתנדבים ושורה להפרש שהתלמיד מזין.',
      nudge: { target: 'diffControls', text: 'הזן הפרש לכל יום בכפתורים או בחיצים, ואז לחץ בדוק הפרשים.' }, setup: diffScene
    },
    {
      mode: 'quiz', tA: 'שכיחות יחסית', sub: 'במקור א׳ ' + m('12') + ' מתוך ' + m('40') + ' תצפיות בקטגוריה. במקור ב׳ ' + m('15') + ' מתוך ' + m('60') + '. איזה מקור מדווח על שכיחות יחסית גבוהה יותר?',
      tip: 'כשגדלי המקורות שונים, מחלקים בגודל הכולל לפני שמשווים.', btn: 'המשך ←', win: 'נכון. משווים שכיחות יחסית ולא מספרים מוחלטים.',
      wrongSay: 'חלק כל שכיחות בגודל המקור שלה, ואז השווה אחוזים.',
      opts: [
        { t: 'מקור ב׳, כי ' + m('15') + ' גדול מ־' + m('12'), f: 'השוואת מספרים מוחלטים כשהמקורות שונים בגודלם. מקור ב׳ גדול יותר, ולכן ספר יותר.' },
        { t: 'אי אפשר להשוות כי הגדלים שונים', f: 'שכיחות יחסית נועדה בדיוק להשוואה כזו: חולקים בגודל המקור.' },
        { t: 'מקור א׳', c: true, f: 'נכון: ' + m('12 ÷ 40 = 30%') + ' מול ' + m('15 ÷ 60 = 25%') + '.' },
        { t: 'שווה, כי ההפרש ' + m('3') + ' בשני המקורות', f: m('15 − 12 = 3') + ' אינו מדד יחסי. צריך לחלק בגודל הכולל של כל מקור.' }
      ],
      hints: ['אל תשווה ' + m('12') + ' ל־' + m('15') + ' ישירות.', 'חשב ' + m('12 ÷ 40') + ' ו־' + m('15 ÷ 60') + '.', m('0.30') + ' גדול מ־' + m('0.25') + '.']
    },
    {
      mode: 'scene', tA: 'אותו ציר?',
      sub: 'שתי עמודות, ' + m('25') + ' ו־' + m('30') + '. החלף את הציר ובדוק מה היחס האמיתי.',
      tip: 'גרף עם ציר שאינו מתחיל באפס מגזים בהבדלים. חזור לציר מאפס לפני שמסיקים.',
      cue: 'הפעל ציר מ־0 ובחר את היחס האמיתי', cueDone: 'תיקנת את המסקנה. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'גרף שתי עמודות, ' + '25 ו־30, שאפשר להציג עם ציר שמתחיל ב־20 או ב־0.',
      nudge: { target: 'axisBox', text: 'לחץ על מתג הציר כדי לראות את אותם ערכים מציר אפס.' }, setup: axisScene
    },
    {
      mode: 'quiz', tA: 'קריאת גרף', sub: 'בגרף עמודות ציר הגובה מתחיל ב־' + m('20') + '. עמודה א׳ מציגה ' + m('25') + ' ועמודה ב׳ מציגה ' + m('30') + '. מה נכון?',
      tip: 'בדוק קודם איפה הציר מתחיל, ורק אז קרא את גובה העמודות.', btn: 'המשך ←', win: 'נכון. מחשבים יחס מהערכים ולא מהגובה החזותי.',
      wrongSay: 'חשב את היחס מהערכים עצמם, לא מהגובה שנראה.',
      opts: [
        { t: 'ב׳ גבוה פי שניים', f: 'זה הגובה מעל ציר שמתחיל ב־' + m('20') + ': ' + m('10 ÷ 5 = 2') + '. הוא מטעה.' },
        { t: 'א׳ גדול מב׳ כי העמודה רחבה יותר', f: 'רוחב עמודה אינו נתון. הערך נקרא מהגובה ומהציר.' },
        { t: 'צריך לבדוק שהצירים זהים; היחס האמיתי ' + m('30 ÷ 25 = 1.2'), c: true, f: 'נכון: מחלקים את הערכים עצמם, ' + m('30 ÷ 25 = 1.2') + '.' },
        { t: 'אי אפשר להסיק כלום משני גרפים', f: 'אפשר להסיק, אחרי יישור הצירים או קריאת הערכים.' }
      ],
      hints: ['שים לב איפה מתחיל הציר.', 'השתמש בערכים ' + m('25') + ' ו־' + m('30') + ' ולא בגובה.', 'חשב ' + m('30 ÷ 25') + '.']
    },
    {
      mode: 'scene', tA: 'מאזנת הממוצע המאוחד',
      sub: 'קבוצה א׳: ארבעה תלמידים, ממוצע ' + m('80') + '. קבוצה ב׳: שישה תלמידים, ממוצע ' + m('70') + '. מצא את נקודת האיזון.',
      tip: 'הקבוצה הגדולה מושכת חזק יותר, ולכן האיזון לא באמצע.',
      cue: 'מצא איזון ובחר מה הוא מגלה', cueDone: 'מצאת את הממוצע המאוחד. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'ציר מ־70 עד 80 עם שתי קבוצות בקצותיו ונקודת איזון שאפשר להזיז.',
      nudge: { target: 'balance', text: 'גרור את נקודת האיזון או הזז אותה בכפתורים או בחיצים, ואז בדוק איזון.' }, setup: balanceScene
    },
    {
      mode: 'quiz', tA: 'ממוצע מאוחד', sub: 'קבוצה א׳: ' + m('4') + ' תלמידים וממוצע ' + m('80') + '. קבוצה ב׳: ' + m('6') + ' תלמידים וממוצע ' + m('70') + '. מהו הממוצע של כל ' + m('10') + ' התלמידים?',
      tip: 'חבר את כל הציונים של שתי הקבוצות וחלק בכל התלמידים.', btn: 'המשך ←', win: 'נכון. ממוצע מאוחד הוא סך כל הערכים חלקי סך כל התצפיות.',
      wrongSay: 'מצא קודם את סכום כל קבוצה: גודל כפול ממוצע.',
      opts: [
        { t: m('75'), f: 'זה ממוצע הממוצעים. הוא לא מתחשב בכך שקבוצה ב׳ גדולה יותר.' },
        { t: m('74'), c: true, f: 'נכון: ' + m('(320 + 420) ÷ 10 = 740 ÷ 10 = 74') + '.' },
        { t: m('76'), f: 'שקללת הפוך: ' + m('(6 · 80 + 4 · 70) ÷ 10') + '. הקבוצה הגדולה צריכה למשוך לכיוונה.' },
        { t: m('150'), f: 'זה סכום הממוצעים. ממוצע דורש גם חילוק.' }
      ],
      hints: ['אל תחשב ממוצע של שני הממוצעים.', 'סכום א׳ ' + m('4 · 80') + ', סכום ב׳ ' + m('6 · 70') + '.', 'חלק את ' + m('320 + 420') + ' בעשרה.']
    },
    {
      mode: 'quiz', tA: 'ממוצע חסר', sub: m('20') + ' תלמידים משתי קבוצות, ממוצע מאוחד ' + m('74') + '. בקבוצה א׳ ' + m('12') + ' תלמידים וממוצע ' + m('78') + '. מהו ממוצע קבוצה ב׳ (' + m('8') + ' תלמידים)?',
      tip: 'חלץ את הסכום החסר: סכום כולל פחות סכום ידוע, ואז חלק בגודל הקבוצה.', btn: 'לסיכום ←', win: 'נכון. סכום כולל פחות סכום ידוע, ואז חלוקה בגודל הקבוצה.',
      wrongSay: 'התחל מסכום הציונים של כל ' + m('20') + ' התלמידים.',
      opts: [
        { t: m('70'), f: 'חישבת ' + m('2 · 74 − 78') + ', כאילו הקבוצות שוות בגודלן. הן ' + m('12') + ' ו־' + m('8') + '.' },
        { t: m('68'), c: true, f: 'נכון: ' + m('20 · 74 = 1480') + ', ' + m('12 · 78 = 936') + ', ' + m('1480 − 936 = 544') + ', ' + m('544 ÷ 8 = 68') + '.' },
        { t: m('78'), f: 'העתקת את ממוצע הקבוצה הידועה. הממוצע המאוחד הוא ' + m('74') + ', ולכן ב׳ נמוכה יותר.' },
        { t: m('544'), f: 'זה הסכום של קבוצה ב׳. לא חילקת בגודל הקבוצה, ' + m('8') + '.' }
      ],
      hints: ['מצא סכומים, לא רק ממוצעים.', 'סכום כולל ' + m('20 · 74') + ', סכום ידוע ' + m('12 · 78') + '.', 'חלק את ההפרש בין הסכומים ב־' + m('8') + '.']
    },
    {
      mode: 'finish', tA: 'השוואת המקורות הושלמה', sub: 'משווים יום מול יום, בודקים צירים ושוקלים לפי גודל הקבוצה.',
      tip: 'כל הכבוד. עכשיו אתה יודע לשלב נתונים משני מקורות.',
      cue: 'אפשר לתרגל במכונה או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'מה לזכור משני מקורות:',
      formula: 'הפרש = מקור אחד פחות מקור שני · בודקים שהציר מתחיל באפס · שכיחות יחסית = שכיחות ÷ גודל המקור · ממוצע מאוחד = סכום א׳ + סכום ב׳ ÷ גודל א׳ + גודל ב׳'
    }
  ];

  window.NoamGame.boot({
    slug: 'two-data-sources-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'שכיחות יחסית', math: '12 ÷ 40 = 30%' },
      { step: 4, name: 'בדיקת צירים בגרף', math: '30 ÷ 25 = 1.2' },
      { step: 6, name: 'ממוצע מאוחד', math: '(320 + 420) ÷ 10 = 74' },
      { step: 7, name: 'ממוצע חסר', math: '(1480 − 936) ÷ 8 = 68' }
    ],
    bonus: {
      label: 'מכונת שני מקורות 🎲', closeLabel: 'סגור את המכונה',
      hint: 'מגרילים שתי קבוצות ומחשבים ממוצע מאוחד או ממוצע חסר.',
      setup: function (box, ctx) {
        var round = -1, g = null, answer = 0, guess = 50;
        var sub = null, guessNode = null, ok = null;
        function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function make() {
          for (var t = 0; t < 600; t += 1) {
            var n1 = rnd(2, 8), n2 = rnd(2, 8), a1 = rnd(50, 95), a2 = rnd(50, 95);
            var s = n1 * a1 + n2 * a2;
            if (a1 !== a2 && s % (n1 + n2) === 0) return { n1: n1, n2: n2, a1: a1, a2: a2, M: s / (n1 + n2) };
          }
          return { n1: 3, n2: 2, a1: 6, a2: 11, M: 8 };
        }
        function show() {
          var missing = round % 2 === 1;
          answer = missing ? g.a2 : g.M;
          sub.innerHTML = missing
            ? 'קבוצה א׳: ' + m(String(g.n1)) + ' תלמידים, ממוצע ' + m(String(g.a1)) + '. קבוצה ב׳: ' + m(String(g.n2)) + ' תלמידים. הממוצע המאוחד ' + m(String(g.M)) + '. מהו ממוצע קבוצה ב׳?'
            : 'קבוצה א׳: ' + m(String(g.n1)) + ' תלמידים, ממוצע ' + m(String(g.a1)) + '. קבוצה ב׳: ' + m(String(g.n2)) + ' תלמידים, ממוצע ' + m(String(g.a2)) + '. מהו הממוצע המאוחד?';
          guess = 50; setGuess(0); ok.hidden = true;
        }
        function setGuess(delta) {
          guess = clamp(guess + delta, 0, 100);
          guessNode.textContent = String(guess);
          guessNode.setAttribute('aria-valuenow', String(guess));
          guessNode.setAttribute('aria-valuetext', String(guess));
        }
        box.innerHTML = '<div class="bTitle">מכונת שני מקורות</div><div class="bSub" data-bsub></div>'
          + '<div class="stepper"><div class="unit" dir="ltr">'
          + '<button type="button" data-bd="-10" aria-label="הפחת 10 מהתשובה" style="' + BTN + '">−10</button>'
          + '<button type="button" data-bd="-1" aria-label="הפחת 1 מהתשובה" style="' + BTN + '">−</button>'
          + '<span class="var math" data-bguess role="spinbutton" tabindex="0" aria-label="תשובה מספרית" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" style="min-width:48px">50</span>'
          + '<button type="button" data-bd="1" aria-label="הוסף 1 לתשובה" style="' + BTN + '">+</button>'
          + '<button type="button" data-bd="10" aria-label="הוסף 10 לתשובה" style="' + BTN + '">+10</button></div></div>'
          + '<div class="bOk" data-bok role="status" hidden aria-live="polite"></div>'
          + '<button type="button" class="bDice" data-bcheck style="min-height:44px">בדוק תשובה</button>'
          + '<button type="button" class="bDice" data-broll style="min-height:44px">🎲 תרגיל חדש</button>';
        sub = box.querySelector('[data-bsub]'); guessNode = box.querySelector('[data-bguess]'); ok = box.querySelector('[data-bok]');
        box.querySelectorAll('[data-bd]').forEach(function (button) {
          button.addEventListener('click', function () { setGuess(Number(button.getAttribute('data-bd'))); });
        });
        guessNode.addEventListener('keydown', function (event) {
          var delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
          if (!delta) return;
          event.preventDefault(); setGuess(delta);
        });
        box.querySelector('[data-bcheck]').addEventListener('click', function () {
          var missing = round % 2 === 1;
          ok.hidden = false;
          if (guess === answer) {
            ctx.sfx('correct'); ok.style.color = GOOD;
            ok.innerHTML = 'נכון! ' + (missing
              ? m('(' + g.M + ' · ' + (g.n1 + g.n2) + ' − ' + g.n1 + ' · ' + g.a1 + ') ÷ ' + g.n2 + ' = ' + answer)
              : m('(' + g.n1 + ' · ' + g.a1 + ' + ' + g.n2 + ' · ' + g.a2 + ') ÷ ' + (g.n1 + g.n2) + ' = ' + answer));
          } else {
            ctx.sfx('error'); ok.style.color = BAD;
            ok.textContent = !missing && guess === (g.a1 + g.a2) / 2
              ? 'זה ממוצע הממוצעים. שקלל לפי גודל כל קבוצה: סכום א׳ ועוד סכום ב׳, חלקי כל התלמידים.'
              : missing ? 'חשב סכום כולל פחות סכום ידוע, ואז חלק בגודל קבוצה ב׳.' : 'חשב גודל כפול ממוצע לכל קבוצה, חבר וחלק בסך התלמידים.';
          }
        });
        box.querySelector('[data-broll]').addEventListener('click', function () {
          round += 1; g = make(); ctx.sfx('click'); show();
        });
        round = 0; g = make(); show();
      }
    }
  });
}());
