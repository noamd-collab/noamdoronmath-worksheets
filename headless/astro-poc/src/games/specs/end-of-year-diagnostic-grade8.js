/** נושא 60 (ח׳): אבחון סוף שנה, מפת ארבע תחנות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330;
  var SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
  function fmt(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function sup(n) { return String(n).split('').map(function (d) { return SUP[Number(d)]; }).join(''); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, Math.round(n))); }
  function mt(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="ltr" text-anchor="middle" font-family="Secular One,sans-serif" font-size="'
      + (size || 20) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function ht(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="rtl" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="700" font-size="'
      + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function panel(x, y, width, height) {
    return '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height
      + '" rx="12" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>';
  }
  function inputArt(id, low, high, value, label) {
    var art = '<line x1="80" y1="278" x2="322" y2="278" stroke="' + PAL.line + '" stroke-width="5"/>';
    for (var i = low; i <= high; i += 1) {
      var x = 80 + (i - low) / (high - low) * 242;
      art += '<line x1="' + x + '" y1="272" x2="' + x + '" y2="284" stroke="' + PAL.ink + '"/>';
      art += mt(x, 310, fmt(i), 14);
    }
    return art + '<style>#' + id + ':focus-visible{outline:none}#' + id + ':focus-visible .focusRing{stroke:#b45309;stroke-width:5}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="' + label
      + '" aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="focusRing" r="16" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  /** Shared input: drag, minus/plus buttons, arrow keys, Enter or Space to check. Each scene owns its own model. */
  function attachInput(ctx, cfg) {
    var value = cfg.start, done = false, handle = ctx.el(cfg.id);
    var controls = ctx.extra('<style>#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}</style>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:8px">'
      + '<b>' + cfg.label + '</b><div dir="ltr" style="display:flex;gap:10px;align-items:center">'
      + '<button type="button" data-shift="-1" aria-label="' + cfg.minus + '" style="min-width:48px;min-height:48px">−</button>'
      + '<bdi data-value dir="ltr" aria-live="polite" style="min-width:40px;font-weight:700"></bdi>'
      + '<button type="button" data-shift="1" aria-label="' + cfg.plus + '" style="min-width:48px;min-height:48px">+</button></div></div>'
      + '<div style="text-align:center;font-size:13px;padding:4px">גררו את הידית, לחצו על כפתורי פחות ויותר, או השתמשו בחיצי המקלדת. Enter או Space בודקים. Home ו־End מגיעים לקצות הטווח.</div>');
    var live = controls.querySelector('[data-value]');
    function refresh() {
      handle.setAttribute('transform', 'translate(' + (80 + (value - cfg.low) / (cfg.high - cfg.low) * 242) + ' 278)');
      handle.setAttribute('aria-valuenow', String(value));
      handle.setAttribute('aria-valuetext', cfg.label + ': ' + fmt(value) + (done ? '; הבדיקה הצליחה' : '; Enter או Space לבדיקה'));
      live.textContent = fmt(value);
      cfg.render(value, done);
    }
    function setValue(n) {
      if (done) return;
      value = clamp(n, cfg.low, cfg.high);
      refresh();
    }
    function check() {
      if (done) return;
      if (cfg.correct(value)) {
        done = true;
        refresh();
        cfg.success(value);
        ctx.sfx('correct');
        ctx.solved();
        ctx.burst(12);
      } else { ctx.sfx('error'); cfg.wrong(value); }
    }
    controls.querySelectorAll('[data-shift]').forEach(function (b) {
      b.addEventListener('click', function () { setValue(value + Number(b.getAttribute('data-shift'))); });
    });
    var checkButton = ctx.button(cfg.checkLabel, check, { id: cfg.id + 'Check', target: cfg.id + 'Check' });
    checkButton.style.minWidth = '160px'; checkButton.style.minHeight = '48px';
    checkButton.setAttribute('aria-label', cfg.checkLabel);
    handle.addEventListener('keydown', function (e) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (delta) { e.preventDefault(); setValue(value + delta); }
      else if (e.key === 'Home') { e.preventDefault(); setValue(cfg.low); }
      else if (e.key === 'End') { e.preventDefault(); setValue(cfg.high); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); }
    });
    ctx.drag(handle, {
      move: function (x) { setValue(cfg.low + (x - 80) / 242 * (cfg.high - cfg.low)); },
      end: check
    });
    ctx.register(cfg.id, handle);
    refresh();
  }
  function scaleScene(ctx) {
    ctx.draw(panel(16, 6, 370, 40) + mt(201, 35, '1 : 250', 20, PAL.dark)
      + ht(201, 68, 'התוכנית של הגינה: סרגל של ס״מ', 13)
      + '<rect id="planBar" x="60" y="82" width="54" height="34" rx="4" fill="' + PAL.main + '" opacity="0.8"/>'
      + mt(201, 150, '3 × 250 = 750', 22, PAL.main, 'scaleCalc')
      + mt(201, 188, '750 cm = 7.5 m', 22, PAL.dark, 'scaleReal')
      + ht(201, 226, 'הגינה האמיתית צריכה להיות 20 מ׳. כוונו את הסרגל', 14, PAL.ink, 'scaleStatus')
      + inputArt('scaleHandle', 1, 12, 3, 'אורך בתוכנית בסנטימטרים; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'scaleHandle', label: 'ס״מ בתוכנית', low: 1, high: 12, start: 3,
      minus: 'הקטן את האורך בתוכנית בסנטימטר', plus: 'הגדל את האורך בתוכנית בסנטימטר', checkLabel: 'בדוק את האורך',
      correct: function (v) { return v * 250 === 2000; },
      render: function (v, done) {
        var cm = v * 250, mm = cm / 100;
        ctx.el('planBar').setAttribute('width', String(v * 18));
        ctx.el('planBar').setAttribute('x', String(201 - v * 9));
        ctx.el('scaleCalc').textContent = v + ' × 250 = ' + cm;
        ctx.el('scaleReal').textContent = cm + ' cm = ' + mm + ' m';
        ctx.caption(done ? m('8 × 250 = 2000 cm = 20 m') : 'כל סנטימטר בתוכנית הוא 250 סנטימטרים במציאות.');
      },
      success: function () {
        ctx.note('נכון: ' + m('8 × 250 = 2000 cm') + ', ומאה סנטימטרים הם מטר: ' + m('2000 ÷ 100 = 20 m') + '.', 'good');
        ctx.say('קודם כופלים בקנה המידה, ואז ממירים למטרים.', { mood: 'happy' });
      },
      wrong: function (v) {
        ctx.note('בהתאמה ' + m(v + ' × 250 = ' + (v * 250) + ' cm') + ' מתקבלים ' + m(String(v * 2.5)) + ' מטרים, לא 20. ' + (v < 8 ? 'האורך קטן מדי.' : 'האורך גדול מדי.'));
      }
    });
  }
  function powerScene(ctx) {
    ctx.draw(panel(16, 6, 370, 40) + mt(201, 35, '2³ · 2⁴ = 2ⁿ', 22, PAL.dark)
      + '<g id="tileRow"></g>'
      + mt(201, 170, '2ⁿ = 2¹', 24, PAL.main, 'powTile')
      + mt(201, 208, '= 2', 22, PAL.dark, 'powValue')
      + ht(201, 238, 'בכפל עם אותו בסיס, מה קורה למעריכים?', 14, PAL.ink, 'powStatus')
      + inputArt('powHandle', 1, 10, 1, 'המעריך n של התוצאה; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'powHandle', label: 'המעריך n', low: 1, high: 10, start: 1,
      minus: 'הקטן את המעריך באחת', plus: 'הגדל את המעריך באחת', checkLabel: 'בדוק את המעריך',
      correct: function (v) { return v === 7; },
      render: function (v, done) {
        var row = '', i;
        for (i = 0; i < 10; i += 1) {
          row += '<rect x="' + (46 + i * 31) + '" y="62" width="26" height="40" rx="5" fill="' + (i < 3 ? PAL.main : (i < 7 ? PAL.dark : '#fff')) + '" stroke="' + PAL.line + '" stroke-width="2" opacity="' + (i < v ? 1 : 0.25) + '"/>';
        }
        ctx.el('tileRow').innerHTML = row;
        ctx.el('powTile').textContent = '2' + sup(v) + ' = ' + Math.pow(2, v);
        ctx.el('powValue').textContent = '8 · 16 ' + (Math.pow(2, v) === 128 ? '=' : '≠') + ' ' + Math.pow(2, v);
        ctx.caption(done ? m('2³ · 2⁴ = 2⁷ = 128') : 'שלושה אריחים כחולים ועוד ארבעה כהים: כמה אריחים בשורה?');
      },
      success: function () {
        ctx.note('נכון: ' + m('3 + 4 = 7') + ', לכן ' + m('2³ · 2⁴ = 2⁷ = 128') + '. בדיקה: ' + m('8 · 16 = 128') + '.', 'good');
        ctx.say('אותו בסיס, מחברים מעריכים.', { mood: 'happy' });
      },
      wrong: function (v) {
        ctx.note('המעריך ' + m(String(v)) + ' נותן ' + m(String(Math.pow(2, v))) + ', אבל ' + m('8 · 16 = 128') + '. ספרו את כל האריחים בשורה.');
      }
    });
  }
  function balanceScene(ctx) {
    ctx.draw(panel(16, 6, 370, 40) + mt(201, 35, '5x − 7 = 2x + 11', 22, PAL.dark)
      + '<rect id="balL" x="90" y="120" width="70" height="20" rx="4" fill="' + PAL.main + '"/>'
      + '<rect id="balR" x="242" y="120" width="70" height="20" rx="4" fill="' + PAL.dark + '"/>'
      + mt(125, 112, '−7', 18, PAL.main, 'balLText') + mt(277, 112, '11', 18, PAL.dark, 'balRText')
      + mt(201, 190, '5x − 7 = 0', 22, PAL.ink, 'balCalc')
      + ht(201, 232, 'שנו את x עד ששני האגפים שווים', 14, PAL.ink, 'balStatus')
      + inputArt('balHandle', 0, 10, 0, 'ערך x לבדיקה; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'balHandle', label: 'ניחוש x', low: 0, high: 10, start: 0,
      minus: 'הקטן את x באחת', plus: 'הגדל את x באחת', checkLabel: 'בדוק הצבה',
      correct: function (v) { return 5 * v - 7 === 2 * v + 11; },
      render: function (v, done) {
        var a = 5 * v - 7, b = 2 * v + 11;
        ctx.el('balL').setAttribute('width', String(Math.max(6, (a + 7) * 2.4)));
        ctx.el('balL').setAttribute('x', String(160 - Math.max(6, (a + 7) * 2.4)));
        ctx.el('balR').setAttribute('width', String(Math.max(6, b * 2.4)));
        ctx.el('balLText').textContent = fmt(a);
        ctx.el('balRText').textContent = fmt(b);
        ctx.el('balCalc').textContent = fmt(a) + ' ' + (a === b ? '=' : (a < b ? '<' : '>')) + ' ' + fmt(b);
        ctx.caption(done ? m('3x = 18 ⇒ x = 6') + ' ; ' + m('23 = 23') : 'האגף השמאלי ' + m('5x − 7') + ' והאגף הימני ' + m('2x + 11') + ' מחושבים מחדש.');
      },
      success: function () {
        ctx.note('נכון: ' + m('5x − 2x = 11 + 7') + ', ' + m('3x = 18') + ', ' + m('x = 6') + '. בדיקה: ' + m('23 = 23') + '.', 'good');
        ctx.say('העברת איבר מאגף לאגף הופכת את סימנו.', { mood: 'happy' });
      },
      wrong: function (v) {
        var a = 5 * v - 7, b = 2 * v + 11;
        ctx.note('בהצבת ' + m('x = ' + v) + ' מתקבל ' + m(fmt(a)) + ' משמאל ו־' + m(String(b)) + ' מימין. ' + (a < b ? 'השמאלי קטן יותר; הגדילו את x.' : 'השמאלי גדול יותר; הקטינו את x.'));
      }
    });
  }
  function graphScene(ctx) {
    var ax = '<line x1="50" y1="226" x2="330" y2="226" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<line x1="50" y1="226" x2="50" y2="34" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<line x1="50" y1="209" x2="290" y2="40" stroke="' + PAL.main + '" stroke-width="3"/>';
    ctx.draw(ax + mt(340, 244, 'x', 16) + mt(36, 40, 'y', 16)
      + '<circle id="graphDot" r="9" fill="' + PAL.dark + '" stroke="#fff" stroke-width="3"/>'
      + mt(250, 100, 'y = 2x + 1', 18, PAL.main)
      + mt(201, 256, '(0, 1)', 18, PAL.dark, 'graphPoint')
      + inputArt('graphHandle', 0, 5, 0, 'ערך x של הנקודה על הישר; חיצים משנים ו־Enter או Space בודקים'));
    attachInput(ctx, {
      id: 'graphHandle', label: 'x של הנקודה', low: 0, high: 5, start: 0,
      minus: 'הקטן את x באחת', plus: 'הגדל את x באחת', checkLabel: 'בדוק את הנקודה',
      correct: function (v) { return 2 * v + 1 === 5; },
      render: function (v, done) {
        var y = 2 * v + 1;
        ctx.el('graphDot').setAttribute('cx', String(50 + v * 48));
        ctx.el('graphDot').setAttribute('cy', String(226 - y * 17));
        ctx.el('graphPoint').textContent = '(' + v + ', ' + y + ')';
        ctx.caption(done ? m('(2, 5)') + ': ' + m('2 · 2 + 1 = 5') : 'מצאו את הנקודה שבה ' + m('y = 5') + '. הערך הראשון בזוג הוא x.');
      },
      success: function () {
        ctx.note('נכון: ' + m('(2, 5)') + ' כי ' + m('2 · 2 + 1 = 5') + '. השיפוע הוא 2: כל צעד ב־x מעלה את y בשניים.', 'good');
        ctx.say('בזוג סדור x תמיד ראשון.', { mood: 'happy' });
      },
      wrong: function (v) {
        ctx.note('בהצבת ' + m('x = ' + v) + ' מקבלים ' + m('y = ' + (2 * v + 1)) + ' ולא 5. ' + (2 * v + 1 < 5 ? 'הגדילו את x.' : 'הקטינו את x.'));
      }
    });
  }
  var steps = [
    {
      mode: 'intro', tA: 'אבחון סוף שנה: מפת ארבע תחנות',
      sub: 'זה לא מבחן, זו מפה. ארבע תחנות: קנה מידה, חזקות, משוואה וגרף.',
      tip: 'שלום, אני אליהו. בכל תחנה נפתור משהו קטן, ובסוף נראה מה מוכן לכיתה ט׳ ומה כדאי לחזק. אפשר לעבוד בגרירה, בכפתורי המסך או במקלדת.',
      emoji: '🗺', eq: m('1 : 250') + ' · ' + m('2³ · 2⁴') + ' · ' + m('5x − 7 = 2x + 11') + ' · ' + m('y = 2x + 1'),
      note: 'זה אבחון מדגמי קצר: הוא אינו מכסה את כל חומר כיתה ח׳, אלא נותן מפה ראשונית.',
      cue: 'נצא לדרך', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'תחנה 1: קנה מידה',
      sub: 'כוונו את הסרגל בגרירה, בכפתורים או בחיצי המקלדת; Enter או Space בודקים.',
      tip: 'בתוכנית בקנה מידה אחד ל־250 כל סנטימטר מייצג 250 סנטימטרים. מצאו כמה סנטימטרים בתוכנית נותנים גינה של עשרים מטרים.',
      cue: 'כוונו את הסרגל לגינה של 20 מטרים', cueDone: 'האורך נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'סרגל של סנטימטרים על תוכנית עם קנה מידה אחד ל־250. מלבן מייצג את הגינה ושורות חישוב מראות את האורך בסנטימטרים ובמטרים. ידית וכפתורים משנים את האורך בתוכנית.',
      nudge: { target: 'scaleHandle', text: 'שנו את האורך בגרירה, בכפתורים או בחיצים ואשרו ב־Enter או Space.' }, setup: scaleScene
    },
    {
      mode: 'quiz', tA: 'שאלה 1: אורך הגינה',
      sub: 'אורך הגינה בתוכנית הוא ' + m('8') + ' ס״מ, וקנה המידה ' + m('1 : 250') + '. מה אורכה האמיתי במטרים?',
      tip: 'כפלו בקנה המידה, ואז המירו מסנטימטרים למטרים.',
      btn: 'המשך ←', win: 'נכון. אלפיים סנטימטרים הם עשרים מטרים.', wrongSay: 'אחרי הכפל בקנה המידה עדיין צריך להמיר סנטימטרים למטרים.',
      opts: [
        { t: m('2000') + ' מ׳', f: 'הכפל נכון, אבל 2000 הם סנטימטרים. לא המרתם למטרים: ' + m('2000 ÷ 100 = 20') + '.' },
        { t: m('200') + ' מ׳', f: 'המרתם בחלוקה ב־10. במטר יש 100 סנטימטרים ולא 10.' },
        { t: m('20') + ' מ׳', c: true, f: m('8 × 250 = 2000 cm') + ' וגם ' + m('2000 ÷ 100 = 20 m') + '.' },
        { t: m('0.032') + ' מ׳', f: 'חילקתם ' + m('8 ÷ 250') + ' במקום לכפול בקנה המידה.' }
      ],
      hints: ['חשבו ' + m('8 × 250') + '.', 'מאה סנטימטרים הם מטר אחד.']
    },
    {
      mode: 'scene', tA: 'תחנה 2: חזקות',
      sub: 'כוונו את המעריך בגרירה, בכפתורים או בחיצי המקלדת; Enter או Space בודקים.',
      tip: 'שלושה אריחים של שתיים ועוד ארבעה אריחים של שתיים מתחברים לשורה אחת. מצאו את המעריך של השורה כולה.',
      cue: 'כוונו את מעריך השורה', cueDone: 'המעריך נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שורה של עד עשרה אריחים: שלושה אריחי שתיים ועוד ארבעה אריחים נוספים. שורות חישוב מראות את החזקה ואת ערכה. ידית וכפתורים משנים את המעריך.',
      nudge: { target: 'powHandle', text: 'שנו את המעריך בגרירה, בכפתורים או בחיצים ואשרו ב־Enter או Space.' }, setup: powerScene
    },
    {
      mode: 'quiz', tA: 'שאלה 2: כפל חזקות',
      sub: 'חשבו: ' + m('2³ × 2⁴') + '.',
      tip: 'באותו בסיס, מה עושים עם המעריכים?',
      btn: 'המשך ←', win: 'נכון. שלוש ועוד ארבע הן שבע, ולכן 128.', wrongSay: 'בכפל עם אותו בסיס המעריכים מתחברים.',
      opts: [
        { t: m('2¹² = 4096'), f: 'כפלתם מעריכים: ' + m('3 × 4 = 12') + '. בכפל חזקות עם אותו בסיס מחברים.' },
        { t: m('4⁷'), f: 'כפלתם את הבסיסים. הבסיס נשאר 2.' },
        { t: m('24'), f: 'חיברתם את הערכים ' + m('8') + ' ו־' + m('16') + ' במקום לכפול אותם.' },
        { t: m('2⁷ = 128'), c: true, f: m('3 + 4 = 7') + ' וגם ' + m('8 · 16 = 128') + '.' }
      ],
      hints: ['חשבו ' + m('2³') + ' ו־' + m('2⁴') + ' בנפרד.', 'חיבור מעריכים נותן ' + m('2⁷') + '.']
    },
    {
      mode: 'scene', tA: 'תחנה 3: משוואה',
      sub: 'שנו את x בגרירה, בכפתורים או בחיצי המקלדת; Enter או Space בודקים.',
      tip: 'חמש פעמים איקס פחות 7 שווה שתיים איקס ועוד 11. חפשו איקס ששני האגפים שווים בו.',
      cue: 'מצאו x ששני האגפים שווים', cueDone: 'האגפים שווים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משוואה: חמש איקס פחות 7 שווה שתי איקס ועוד 11. שני פסים מראים את ערכי האגפים ושורת חישוב משווה ביניהם. ידית וכפתורים משנים את איקס.',
      nudge: { target: 'balHandle', text: 'שנו את x בגרירה, בכפתורים או בחיצים ואשרו ב־Enter או Space.' }, setup: balanceScene
    },
    {
      mode: 'quiz', tA: 'שאלה 3: פתרון משוואה',
      sub: 'פתרו: ' + m('5x − 7 = 2x + 11') + '.',
      tip: 'העבירו את איברי x לאגף אחד ואת המספרים לאגף השני, והפכו סימן בכל העברה.',
      btn: 'המשך ←', win: 'נכון. שלוש איקס שווה 18, ולכן x שווה 6.', wrongSay: 'כשמעבירים איבר לאגף השני הופכים את סימנו.',
      opts: [
        { t: m('x = −6'), f: 'הפכתם סימן בסוף הפתרון. ' + m('3x = 18') + ' נותן ' + m('x = 6') + '. בדיקה: ' + m('5 · 6 − 7 = 23') + '.' },
        { t: m('x = 4        3'), f: 'חיסרתם 7 במקום להוסיף: ' + m('3x = 11 − 7') + '. צריך ' + m('11 + 7 = 18') + '.' },
        { t: m('x = 18        7'), f: 'חיברתם ' + m('2x') + ' במקום להפחית: ' + m('7x = 18') + '. צריך ' + m('5x − 2x = 3x') + '.' },
        { t: m('x = 6'), c: true, f: m('5x − 2x = 11 + 7') + ', ' + m('3x = 18') + ', ' + m('x = 6') + '. בדיקה: ' + m('23 = 23') + '.' }
      ],
      hints: ['הפחיתו ' + m('2x') + ' משני האגפים.', 'הוסיפו 7 לשני האגפים.']
    },
    {
      mode: 'scene', tA: 'תחנה 4: גרף',
      sub: 'הזיזו את הנקודה בגרירה, בכפתורים או בחיצי המקלדת; Enter או Space בודקים.',
      tip: 'הנקודה נעה על הישר ' + m('y = 2x + 1') + '. מצאו את הנקודה שבה y שווה 5.',
      cue: 'הניחו את הנקודה כך ש־y שווה 5', cueDone: 'הנקודה נמצאת. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'מערכת צירים עם הישר y שווה שתיים איקס ועוד אחד. נקודה נעה על הישר ושורת טקסט מציגה את הזוג הסדור שלה. ידית וכפתורים משנים את איקס של הנקודה.',
      nudge: { target: 'graphHandle', text: 'שנו את x בגרירה, בכפתורים או בחיצים ואשרו ב־Enter או Space.' }, setup: graphScene
    },
    {
      mode: 'quiz', tA: 'שאלה 4: נקודה על ישר',
      sub: 'איזו נקודה נמצאת על הישר ' + m('y = 2x + 1') + '?',
      tip: 'הציבו את ה־x של כל נקודה ובדקו שה־y מתאים.',
      btn: 'המשך ←', win: 'נכון. שתיים כפול שלוש ועוד אחת הן שבע.', wrongSay: 'הציבו את הערך הראשון בזוג בנוסחה וחשבו.',
      opts: [
        { t: m('(3, 5)'), f: 'הצבת ' + m('x = 3') + ' נותנת ' + m('2 · 3 + 1 = 7') + ' ולא 5.' },
        { t: m('(7, 3)'), f: 'החלפתם בין x ל־y. עבור ' + m('x = 7') + ' מתקבל ' + m('y = 15') + '.' },
        { t: m('(3, 7)'), c: true, f: m('2 · 3 + 1 = 7') + ', לכן הנקודה על הישר.' },
        { t: m('(1, 4)'), f: 'הצבת ' + m('x = 1') + ' נותנת ' + m('2 · 1 + 1 = 3') + ' ולא 4.' }
      ],
      hints: ['הערך הראשון בזוג הוא x.', 'חשבו ' + m('2 · 3 + 1') + '.']
    },
    {
      mode: 'quiz', tA: 'בונוס א: פתיחת סוגריים',
      sub: 'בונוס אופציונלי. פשטו: ' + m('3(x − 4) − 2(x − 1)') + '.',
      tip: 'פתחו כל סוגריים לחוד. המינוס לפני הסוגריים השניים חל על שני האיברים.',
      btn: 'המשך ←', win: 'נכון. מתקבל x פחות 10.', wrongSay: 'שימו לב לסימן של מינוס 2 כפול מינוס 1.',
      opts: [
        { t: m('x − 14'), f: 'חישבתם ' + m('−2 · (−1)') + ' כמינוס 2. התוצאה פלוס 2.' },
        { t: m('x − 11'), f: 'כתבתם פלוס 1 במקום פלוס 2: ' + m('−2 · (−1) = 2') + '.' },
        { t: m('x − 10'), c: true, f: m('3x − 12 − 2x + 2 = x − 10') + '.' },
        { t: m('5x − 14'), f: 'חיברתם את הסוגריים השניים במקום להפחית אותם.' }
      ],
      hints: ['חשבו ' + m('3x − 12') + ' ואת ' + m('−2x + 2') + '.', 'כנסו איברים דומים.']
    },
    {
      mode: 'quiz', tA: 'בונוס ב: משולש ישר־זווית',
      sub: 'בונוס אופציונלי. בניצבים של משולש ישר־זווית ' + m('6') + ' ו־' + m('8') + '. מה אורך היתר?',
      tip: 'סכום ריבועי הניצבים שווה לריבוע היתר.',
      btn: 'לסיכום ←', win: 'נכון. 36 ועוד 64 הם 100, ושורש 100 הוא 10.', wrongSay: 'חשבו סכום ריבועים ואז הוציאו שורש.',
      opts: [
        { t: m('14'), f: 'חיברתם את הצלעות. צריך לחבר את הריבועים.' },
        { t: m('100'), f: 'זה ריבוע היתר. שכחתם להוציא שורש: ' + m('√100 = 10') + '.' },
        { t: m('√28'), f: 'חיסרתם את ריבועי הניצבים, כאילו 8 הוא היתר. היתר הוא הצלע שמול הזווית הישרה.' },
        { t: m('10'), c: true, f: m('6² + 8² = 36 + 64 = 100') + ', ו־' + m('√100 = 10') + '.' }
      ],
      hints: ['חשבו ' + m('6²') + ' ו־' + m('8²') + '.', 'היתר הוא שורש הסכום.']
    },
    {
      mode: 'finish', tA: 'מפת החוזקות שלך', sub: 'קנה מידה, חזקות, משוואה, גרף ובונוס.',
      tip: 'זו מפה ולא ציון. תחנה שסומנה לחיזוק כדאי לתרגל במשחקי הנושא, למשל חוקי חזקות ויחסים. האבחון מדגמי וחלקי.',
      cue: 'אפשר לצאת שוב למסלול', btn: 'שחקו שוב ↻', finalLead: 'מה לקחת לכיתה ט׳:',
      formula: 'ממירים יחידות · מחברים מעריכים בכפל · הופכים סימן בהעברה · x ראשון בזוג סדור'
    }
  ];
  window.NoamGame.boot({
    slug: 'end-of-year-diagnostic-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'קנה מידה והמרת יחידות', math: '8 × 250 = 2000 cm = 20 m' },
      { step: 4, name: 'כפל חזקות באותו בסיס', math: '2³ · 2⁴ = 2⁷ = 128' },
      { step: 6, name: 'פתרון משוואה לינארית', math: '5x − 7 = 2x + 11 ⇒ x = 6' },
      { step: 8, name: 'נקודה על גרף של ישר', math: '2 · 3 + 1 = 7' },
      { step: 9, name: 'פתיחת סוגריים וכינוס', math: '3x − 12 − 2x + 2 = x − 10' },
      { step: 10, name: 'משפט פיתגורס', math: '6² + 8² = 100' }
    ]
  });
}());
