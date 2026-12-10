/** נושא 42 — זיהוי מסלול פירוק: ריבוע, צמודים וטרינום עם סימנים. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var GOOD = '#1d7a46', WARM = '#b45309', SOFT = '#fdf0d8';
  var W = 402, H = 350;

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function signed(value) { return value < 0 ? '−' + Math.abs(value) : String(value); }
  function addend(value) { return (value < 0 ? ' − ' : ' + ') + Math.abs(value); }
  function factor(value) { return '(x' + addend(value) + ')'; }
  function svgText(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 19) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function heb(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function cell(x, y, width, height, fill, id) {
    return '<rect' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" width="' + width + '" height="' + height
      + '" fill="' + fill + '" stroke="' + PAL.ink + '" stroke-width="2"/>';
  }
  function liveText(id, x, y, size) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 20) + '" fill="' + PAL.ink + '"></text>';
  }
  function controlsStyle() {
    return '<style>#sceneExtra button,#sceneRow button{min-width:44px;min-height:44px;white-space:normal;max-width:100%}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.ti-controls{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:9px}'
      + '.ti-status{font-size:15px;overflow-wrap:anywhere;text-align:center}'
      + '#sceneSvg [role="slider"]:focus-visible{outline:none}'
      + '#sceneSvg [role="slider"]:focus-visible .ti-dot{stroke:#b45309;stroke-width:7}</style>';
  }
  function checkButton(ctx, id, callback) {
    var button = ctx.button('בדוק את הפירוק', callback, { id: id });
    button.setAttribute('aria-label', 'בדוק את הפירוק לפי האיברים של הביטוי המקורי');
    button.style.minHeight = '44px'; button.style.minWidth = '150px';
    return button;
  }
  /** One integer parameter shared by pointer drag, visible buttons and keys. */
  function slider(ctx, cfg) {
    var value = cfg.start;
    var left = 56, right = 346, y = 305;
    var handle = ctx.el(cfg.id);
    var box = ctx.extra(controlsStyle() + '<div class="ti-controls"><b>' + cfg.label + '</b>'
      + '<button type="button" id="' + cfg.id + 'Minus" aria-label="' + cfg.decrease + '">−</button>'
      + '<bdi id="' + cfg.id + 'Value" dir="ltr" aria-live="polite" style="min-width:36px">' + value + '</bdi>'
      + '<button type="button" id="' + cfg.id + 'Plus" aria-label="' + cfg.increase + '">+</button></div>'
      + '<div id="' + cfg.id + 'Readout" class="ti-status" role="status" aria-live="polite"></div>'
      + '<div class="ti-controls">' + (cfg.extra || '') + '</div>');
    var less = box.querySelector('#' + cfg.id + 'Minus');
    var more = box.querySelector('#' + cfg.id + 'Plus');
    var valueNode = box.querySelector('#' + cfg.id + 'Value');
    var readout = box.querySelector('#' + cfg.id + 'Readout');
    var check = checkButton(ctx, cfg.id + 'Check', function () { cfg.check(value); });
    ctx.register(cfg.id + 'Controls', box);
    function update(next) {
      value = clamp(Math.round(next), cfg.min, cfg.max);
      handle.setAttribute('transform', 'translate(' + (left + (value - cfg.min) * (right - left) / (cfg.max - cfg.min)) + ' ' + y + ')');
      handle.setAttribute('aria-valuenow', String(value));
      handle.setAttribute('aria-valuetext', cfg.describe(value));
      valueNode.textContent = cfg.visible(value);
      readout.textContent = cfg.describe(value);
      less.disabled = value === cfg.min; more.disabled = value === cfg.max;
      cfg.render(value);
    }
    less.addEventListener('click', function () { update(value - 1); });
    more.addEventListener('click', function () { update(value + 1); });
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); update(value + delta); }
      else if (event.key === 'Home') { event.preventDefault(); update(cfg.min); }
      else if (event.key === 'End') { event.preventDefault(); update(cfg.max); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); cfg.check(value); }
    });
    ctx.drag(handle, {
      move: function (x) { update(cfg.min + (x - left) * (cfg.max - cfg.min) / (right - left)); },
      end: function () { cfg.check(value); }
    });
    update(value);
    return { box: box, check: check, refresh: function () { update(value); } };
  }
  function sliderSvg(id, label, min, max, start, leftLabel, rightLabel) {
    return '<line x1="56" y1="305" x2="346" y2="305" stroke="' + PAL.line + '" stroke-width="6" stroke-linecap="round"/>'
      + heb(64, 346, leftLabel, 12) + heb(338, 346, rightLabel, 12)
      + '<g id="' + id + '" role="slider" tabindex="0" aria-label="' + label + '" aria-valuemin="' + min
      + '" aria-valuemax="' + max + '" aria-valuenow="' + start + '" aria-valuetext="מוכן לשינוי" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="ti-dot" r="12" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function celebrate(ctx, note, win) {
    ctx.note(note, 'good'); ctx.solved(); ctx.sfx('correct'); ctx.burst(14);
    ctx.say(win, { mood: 'happy', attn: true });
  }

  function rebuildSquare(ctx) {
    var completed = false;
    // The area model uses x > 0; the polynomial identity itself holds for all real x.
    ctx.draw(svgText(201, 25, 'x² + 8x + 16', 24, PAL.main)
      + heb(201, 49, 'שחזרו צלע אחת משני פסי השטח', 14)
      + cell(78, 76, 100, 100, PAL.soft)
      + cell(178, 76, 18, 100, SOFT, 'squareRight')
      + cell(78, 176, 100, 18, SOFT, 'squareBottom')
      + cell(178, 176, 18, 18, '#e9f9ef', 'squareCorner')
      + svgText(128, 132, 'x²', 25)
      + liveText('squareTermR', 191, 132, 17) + liveText('squareTermB', 128, 195, 17)
      + liveText('squareTermC', 191, 195, 17)
      + svgText(128, 69, 'x', 17) + svgText(59, 132, 'x', 17)
      + liveText('squareSideTop', 191, 69, 16) + liveText('squareSideLeft', 59, 195, 16)
      + liveText('squareCandidate', 201, 252, 20)
      + sliderSvg('squareHandle', 'התוספת לצלע הריבוע; חיצים משנים, Enter או רווח בודקים', 1, 5, 1, 'הקטנה', 'הגדלה'));
    slider(ctx, {
      id: 'squareHandle', label: 'התוספת לצלע', min: 1, max: 5, start: 1,
      decrease: 'הקטן את התוספת לצלע באחת', increase: 'הגדל את התוספת לצלע באחת',
      visible: function (a) { return String(a); },
      describe: function (a) { return 'תוספת ' + a + '; מקדם האיבר האמצעי ' + (2 * a) + ' מתוך 8; האיבר הקבוע ' + (a * a) + ' מתוך 16.'; },
      render: function (a) {
        var size = 18 * a, centre = 178 + size / 2, vertical = 176 + size / 2;
        ctx.el('squareRight').setAttribute('width', size);
        ctx.el('squareBottom').setAttribute('height', size);
        ctx.el('squareCorner').setAttribute('width', size); ctx.el('squareCorner').setAttribute('height', size);
        ctx.el('squareTermR').setAttribute('x', centre); ctx.el('squareTermR').textContent = a + 'x';
        ctx.el('squareTermB').setAttribute('y', vertical + 6); ctx.el('squareTermB').textContent = a + 'x';
        ctx.el('squareTermC').setAttribute('x', centre); ctx.el('squareTermC').setAttribute('y', vertical + 6);
        ctx.el('squareTermC').textContent = String(a * a);
        ctx.el('squareSideTop').setAttribute('x', centre); ctx.el('squareSideTop').textContent = String(a);
        ctx.el('squareSideLeft').setAttribute('y', vertical + 6); ctx.el('squareSideLeft').textContent = String(a);
        // Keep the candidate beside the square; its largest size ends above the control track.
        ctx.el('squareCandidate').setAttribute('x', 350); ctx.el('squareCandidate').setAttribute('y', 123);
        ctx.el('squareCandidate').setAttribute('font-size', 15); ctx.el('squareCandidate').textContent = '(x + ' + a + ')²';
        ctx.caption(m('(x + ' + a + ')² = x² + ' + (2 * a) + 'x + ' + (a * a)));
      },
      check: function (a) {
        if (a === 4) {
          ctx.caption(m('x² + 8x + 16 = (x + 4)²'));
          if (!completed) {
            completed = true;
            celebrate(ctx, 'שני פסי ' + m('4x') + ' נותנים ' + m('8x') + ', והפינה היא ' + m('4² = 16') + '. זו אותה תוספת בשתי הצלעות.', 'נכון. בדקת גם את האיבר האמצעי וגם את הקבוע.');
          } else ctx.note('הפירוק עדיין נכון: ' + m('(x + 4)²') + '.', 'good');
        } else {
          ctx.sfx('error');
          ctx.note('עדיין לא: התוספת ' + m(String(a)) + ' נותנת מקדם ' + m(String(2 * a)) + ' במקום ' + m('8') + ', וקבוע ' + m(String(a * a)) + ' במקום ' + m('16') + '.');
        }
      }
    });
    ctx.note('לשרטוט בלבד מניחים ' + m('x > 0') + '. הזהות תקפה לכל מספר ממשי. שנו את התוספת ובדקו את שני האיברים, לא רק את הפינה.');
  }

  function cancellationRoute(ctx) {
    var route = '', completed = false, board;
    ctx.draw(svgText(201, 25, '4y² − 9', 25, PAL.main)
      + heb(201, 49, 'בחרו מסלול ובדקו ארבע מכפלות', 14)
      + liveText('conjFactor', 201, 78, 21)
      + cell(58, 91, 143, 60, PAL.soft) + cell(201, 91, 143, 60, SOFT)
      + cell(58, 151, 143, 60, SOFT) + cell(201, 151, 143, 60, '#e9f9ef')
      + svgText(129, 129, '4y²', 23) + liveText('conjCrossP', 272, 129, 22)
      + liveText('conjCrossN', 129, 189, 22) + liveText('conjConstant', 272, 189, 22)
      + liveText('conjCancel', 201, 240, 20)
      + heb(201, 265, 'האיבר האמצעי חייב להיעלם', 14)
      + sliderSvg('conjHandle', 'המספר בגורמים הצמודים; חיצים משנים, Enter או רווח בודקים', 1, 5, 1, 'הקטנה', 'הגדלה'));
    board = slider(ctx, {
      id: 'conjHandle', label: 'המספר בגורמים', min: 1, max: 5, start: 1,
      decrease: 'הקטן את המספר בגורמים באחת', increase: 'הגדל את המספר בגורמים באחת',
      extra: '<button type="button" id="routeSquare" aria-pressed="false">ריבוע דו־איבר</button>'
        + '<button type="button" id="routeDifference" aria-pressed="false">הפרש ריבועים</button>'
        + '<button type="button" id="routeTrinomial" aria-pressed="false">טרינום כללי</button>',
      visible: function (b) { return String(b); },
      describe: function (b) { return 'המספר בגורמים ' + b + '; האיבר האמצעי מתבטל; האיבר הקבוע מינוס ' + (b * b) + '; היעד מינוס 9.'; },
      render: function (b) {
        ctx.el('conjFactor').textContent = '(2y − ' + b + ')(2y + ' + b + ')';
        ctx.el('conjCrossP').textContent = (2 * b) + 'y';
        ctx.el('conjCrossN').textContent = '−' + (2 * b) + 'y';
        ctx.el('conjConstant').textContent = '−' + (b * b);
        ctx.el('conjCancel').textContent = (2 * b) + 'y − ' + (2 * b) + 'y = 0';
        ctx.caption(m('(2y − ' + b + ')(2y + ' + b + ') = 4y² − ' + (b * b)));
      },
      check: function (b) {
        if (route !== 'difference') {
          ctx.sfx('error'); ctx.note('תחילה בחרו מסלול: ' + m('4y² = (2y)²') + ' ו־' + m('9 = 3²') + ', וביניהם מינוס. אין איבר אמצעי.');
          return;
        }
        if (b !== 3) {
          ctx.sfx('error'); ctx.note('המסלול נכון, אבל ' + m(String(b * b)) + ' אינו ' + m('9') + '. השתמשו במספר שריבועו תשע, לא בתשע עצמה.');
          return;
        }
        ctx.caption(m('4y² − 9 = (2y − 3)(2y + 3)'));
        if (!completed) {
          completed = true;
          celebrate(ctx, 'נכון: ' + m('6y − 6y = 0') + ' ו־' + m('(−3)·3 = −9') + '. ארבע המכפלות מחזירות את המקור.', 'מסלול צמודים מתאים כי יש שני ריבועים ומינוס בלי איבר אמצעי.');
        } else ctx.note('המסלול והמספר עדיין מתאימים.', 'good');
      }
    });
    [['routeSquare', 'square'], ['routeDifference', 'difference'], ['routeTrinomial', 'trinomial']].forEach(function (entry) {
      var button = board.box.querySelector('#' + entry[0]);
      button.addEventListener('click', function () {
        route = entry[1];
        ['routeSquare', 'routeDifference', 'routeTrinomial'].forEach(function (id) {
          board.box.querySelector('#' + id).setAttribute('aria-pressed', String(id === entry[0]));
        });
        if (route === 'difference') ctx.note('מסלול נכון. ' + m('(2y)² − 3²') + ' הוא הפרש ריבועים. כעת התאימו את המספר ובדקו.', 'good');
        else if (route === 'square') ctx.note('ריבוע דו־איבר יוצר איבר אמצעי וקבוע חיובי. כאן הקבוע שלילי ואין איבר אמצעי.');
        else ctx.note('אפשר להתבונן גם במקדם אפס, אבל כאן המסלול הישיר הוא הפרש ריבועים: שני ריבועים עם מינוס.');
      });
    });
    ctx.note('זה אינו ריבוע של הפרש. בחרו את המסלול הישיר, התאימו מספר ובדקו כיצד שתי המכפלות האמצעיות מתבטלות.');
  }

  function signedPairs(ctx) {
    var pairs = [[-20, 1], [-10, 2], [-5, 4], [-4, 5], [-2, 10], [-1, 20]];
    var completed = false;
    ctx.draw(svgText(201, 25, 'x² + x − 20', 24, PAL.main)
      + heb(201, 49, 'המכפלה קבועה; חפשו סכום אחד', 14)
      + liveText('pairFactors', 201, 79, 21)
      + cell(58, 90, 143, 49, PAL.soft) + cell(201, 90, 143, 49, '#e9f9ef')
      + cell(58, 139, 143, 49, SOFT) + cell(201, 139, 143, 49, '#e9f9ef')
      + svgText(129, 122, 'x²', 23) + liveText('pairQx', 272, 122, 22)
      + liveText('pairPx', 129, 171, 22) + svgText(272, 171, '−20', 23)
      + '<line x1="42" y1="245" x2="360" y2="245" stroke="' + PAL.line + '" stroke-width="3"/>'
      + '<line x1="201" y1="238" x2="201" y2="253" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + svgText(201, 273, '0', 13)
      + '<path id="pairNegative" fill="none" stroke="' + WARM + '" stroke-width="4"/>'
      + '<path id="pairPositive" fill="none" stroke="' + GOOD + '" stroke-width="4"/>'
      + liveText('pairNegativeLabel', 120, 236, 13) + liveText('pairPositiveLabel', 240, 229, 13)
      + '<circle id="pairSumDot" cx="201" cy="245" r="6" fill="' + PAL.main + '"/>'
      + sliderSvg('pairHandle', 'זוג גורמים של מינוס עשרים; חיצים משנים, Enter או רווח בודקים', 0, 5, 0, 'זוג קודם', 'זוג הבא'));
    slider(ctx, {
      id: 'pairHandle', label: 'זוג הגורמים', min: 0, max: 5, start: 0,
      decrease: 'עבור לזוג הגורמים הקודם', increase: 'עבור לזוג הגורמים הבא',
      visible: function (index) { return String(index + 1); },
      describe: function (index) {
        var p = pairs[index][0], q = pairs[index][1];
        return 'זוג ' + (index + 1) + ': ' + signed(p) + ' וגם ' + q + '; מכפלה מינוס 20; סכום ' + signed(p + q) + '; היעד 1.';
      },
      render: function (index) {
        var p = pairs[index][0], q = pairs[index][1], sum = p + q;
        var px = 201 + p * 7.95, sx = 201 + sum * 7.95;
        ctx.el('pairFactors').textContent = factor(p) + factor(q);
        ctx.el('pairQx').textContent = q + 'x'; ctx.el('pairPx').textContent = signed(p) + 'x';
        // Signed algebra model: arrows add numbers; negative cells are NOT physical negative areas.
        ctx.el('pairNegative').setAttribute('d', 'M201 245 H' + px + ' m7 -5 l-7 5 l7 5');
        ctx.el('pairPositive').setAttribute('d', 'M' + px + ' 245 V221 H' + sx + ' m-7 -5 l7 5 l-7 5');
        ctx.el('pairNegativeLabel').setAttribute('x', (201 + px) / 2); ctx.el('pairNegativeLabel').textContent = signed(p);
        ctx.el('pairPositiveLabel').setAttribute('x', (px + sx) / 2); ctx.el('pairPositiveLabel').setAttribute('y', 215);
        ctx.el('pairPositiveLabel').textContent = '+' + q;
        ctx.el('pairSumDot').setAttribute('cx', sx);
        ctx.caption(m(factor(p) + factor(q) + ' = x²' + addend(sum) + 'x − 20'));
      },
      check: function (index) {
        var p = pairs[index][0], q = pairs[index][1];
        if (p + q === 1 && p * q === -20) {
          ctx.caption(m('x² + x − 20 = (x − 4)(x + 5)'));
          if (!completed) {
            completed = true;
            celebrate(ctx, 'הסכום ' + m('−4 + 5 = 1') + ' והמכפלה ' + m('(−4)·5 = −20') + '. שני איברי האמצע הם ' + m('−4x + 5x = x') + '.', 'מצוין. מכפלה שלילית דורשת סימנים מנוגדים, והסכום בוחר את הזוג.');
          } else ctx.note('שני התנאים עדיין מתקיימים.', 'good');
        } else {
          ctx.sfx('error'); ctx.note('המכפלה נכונה בכל זוג כאן. אבל הסכום ' + m(signed(p + q)) + ' אינו ' + m('1') + '; לכן האיבר האמצעי לא מתאים.');
        }
      }
    });
    ctx.note('טבלת המכפלות היא מודל אלגברי, לא שטחים שליליים. החיצים מייצגים חיבור מספרים: שלילי ואז חיובי. זהו טרינום שמקדם ' + m('x²') + ' בו אחת.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'כפל מקוצר וטרינום — מפרקים עם אליהו',
      sub: 'שלושה מסלולי פירוק, ובכל מסלול בודקים את כל האיברים.',
      tip: 'שלום, אני אליהו. קודם מזהים את מבנה הביטוי, ואז בוחרים ריבוע, גורמים צמודים או זוג סכום ומכפלה.',
      emoji: '▦', eq: m('x² + (p + q)x + pq = (x + p)(x + q)'),
      note: 'נשחזר ריבוע, נבטל איברי אמצע בגורמים צמודים ונפרק טרינום עם סימנים מנוגדים. לא נפתור משוואות ולא נצמצם שברים.',
      cue: 'בחרו מסלול, פרקו ובדקו בפתיחה', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מהסכום בחזרה לריבוע',
      sub: 'גררו את הידית, השתמשו בכפתורי ההגדלה וההקטנה או בחיצים. Enter או רווח בודקים; אפשר גם בכפתור הבדיקה.',
      tip: 'הריבוע מורכב מריבוע מרכזי, שני פסים זהים ופינה. מצאו תוספת שמחזירה גם שמונה איקס וגם שש עשרה.',
      aspect: [W, H], alt: 'ריבוע מחולק לאיקס בריבוע, שני פסים ששטח כל אחד מהם התוספת כפול איקס, ופינה ששטחה ריבוע התוספת. ידית משנה את התוספת.',
      cue: 'התאימו שני פסים ופינה לביטוי המקורי', cueDone: 'שוחזרה הצלע והפירוק נבדק. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'squareHandleControls', text: 'שנו את התוספת בגרירה, בכפתורים או בחיצים, ואז בדקו גם את המקדם האמצעי וגם את הקבוע.' },
      setup: rebuildSquare
    },
    {
      mode: 'quiz', tA: 'מזהים ריבוע של הפרש', sub: 'איזה פירוק מחזיר בדיוק את ' + m('9z² − 30z + 25') + '?',
      tip: 'הביטויים שמרבעים הם שלוש זד וחמש. בדקו גם את פעמיים מכפלתם ואת סימן האיבר האמצעי.',
      btn: 'המשך ←', win: 'נכון. האיבר האמצעי הוא מינוס פעמיים שלוש זד כפול חמש.',
      wrongSay: 'שני ריבועים בקצוות אינם מספיקים. בדקו את המקדם והסימן של האיבר האמצעי.',
      opts: [
        { t: m('(3z + 5)²'), f: 'זה ריבוע סכום: ' + m('9z² + 30z + 25') + '. האיבר האמצעי חיובי במקום שלילי.' },
        { t: m('(3z − 5)²'), c: true, f: 'נכון: ' + m('(3z)² = 9z²') + ', ' + m('−2·3z·5 = −30z') + ' ו־' + m('5² = 25') + '. כל שלושת האיברים מתאימים.' },
        { t: m('(9z − 5)²'), f: 'פתיחה נותנת ' + m('81z² − 90z + 25') + '. צריך לרבע שלוש זד כדי לקבל תשע זד בריבוע, לא תשע זד.' },
        { t: m('(3z − 5)(3z + 5)'), f: 'גורמים צמודים נותנים ' + m('9z² − 25') + '. האיבר האמצעי נעלם, והקבוע שלילי.' }
      ],
      hints: ['כתבו את האיבר הראשון והאחרון כריבועים: ' + m('(3z)²') + ' ו־' + m('5²') + '.', 'בדקו ' + m('2·3z·5 = 30z') + '. הסימן השלילי באמצע דורש מינוס בתוך הדו־איבר.']
    },
    {
      mode: 'scene', tA: 'איזה מסלול מבטל את האמצע?',
      sub: 'בחרו מסלול בכפתור. שנו את המספר בגרירה, בכפתורים או בחיצים; Enter, רווח או כפתור הבדיקה מאשרים.',
      tip: 'שני איברים ריבועיים עם מינוס וללא איבר אמצעי מזמינים גורמים צמודים. טבלת המכפלות תראה למה.',
      aspect: [W, H], alt: 'טבלת ארבע מכפלות של שני וואי פחות מספר ושני וואי ועוד אותו מספר. שני איברי וואי מנוגדים מתבטלים. ידית משנה את המספר.',
      cue: 'בחרו מסלול ישיר והתאימו את הקבוע', cueDone: 'המסלול והביטול נבדקו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'conjHandleControls', text: 'בחרו הפרש ריבועים, ואז התאימו את המספר בגרירה, בכפתורים או בחיצים. הבדיקה פתוחה גם במקלדת.' },
      setup: cancellationRoute
    },
    {
      mode: 'quiz', tA: 'בחירת מסלול ופירוק עם מקדם', sub: 'בחרו מסלול ישיר ופירוק נכון עבור ' + m('16t² − 81') + '.',
      tip: 'אין איבר אמצעי. כתבו את שני האיברים כריבועים והכניסו את הביטויים שמרבעים לשני גורמים צמודים.',
      btn: 'המשך ←', win: 'נכון. ארבע טי ותשע הם הביטויים שמרבעים, והגורמים נבדלים בסימן.',
      wrongSay: 'בדקו את שני הריבועים ואת ביטול האמצע. תשע בריבוע שווה שמונים ואחת.',
      opts: [
        { t: 'ריבוע דו־איבר: ' + m('(4t − 9)²'), f: 'זה נותן ' + m('16t² − 72t + 81') + '. נוסף איבר אמצעי, והקבוע חיובי.' },
        { t: 'טרינום: ' + m('(16t − 9)(t + 9)'), f: 'פתיחה נותנת ' + m('16t² + 135t − 81') + ': ' + m('144t − 9t = 135t') + ', לא אפס.' },
        { t: 'הפרש ריבועים: ' + m('(4t − 81)(4t + 81)'), f: 'המסלול מתאים אבל המספר לא. מתקבל ' + m('16t² − 6561') + ', כי ' + m('81² = 6561') + '.' },
        { t: 'הפרש ריבועים: ' + m('(4t − 9)(4t + 9)'), c: true, f: 'נכון: ' + m('(4t)² = 16t²') + ' ו־' + m('9² = 81') + '. האמצע ' + m('36t − 36t = 0') + ', והקבוע ' + m('(−9)·9 = −81') + '.' }
      ],
      hints: ['הסימן בין שני הריבועים הוא מינוס, ואין איבר של טי בחזקה אחת.', 'השתמשו בזהות ' + m('a² − b² = (a − b)(a + b)') + ' עם ' + m('a = 4t, b = 9') + '.']
    },
    {
      mode: 'scene', tA: 'זוגות עם מכפלה שלילית',
      sub: 'בחרו זוג בגרירת הידית, בכפתורי זוג קודם וזוג הבא או בחיצים. Enter, רווח או כפתור הבדיקה מאשרים.',
      tip: 'כל זוג כאן כבר נותן מכפלה מינוס עשרים. רק זוג אחד נותן גם סכום אחת, המקדם של איקס.',
      aspect: [W, H], alt: 'טבלת מכפלות של טרינום: איקס בריבוע, שני איברי איקס עם סימנים מנוגדים וקבוע מינוס עשרים. שני חיצים על ישר מספרים מראים את סכום הזוג.',
      cue: 'המכפלה מתאימה. מצאו גם סכום אחת', cueDone: 'הסכום, המכפלה והפתיחה מתאימים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pairHandleControls', text: 'עברו בין הזוגות בגרירה, בכפתורים או בחיצים. חפשו שלילי וחיובי שסכומם אחת, ואז בדקו.' },
      setup: signedPairs
    },
    {
      mode: 'quiz', tA: 'הסימנים קובעים את הסכום', sub: 'פרקו את ' + m('x² − 2x − 35') + '.',
      tip: 'מקדם איקס בריבוע הוא אחת. חפשו שני מספרים שסכומם מינוס שתיים ומכפלתם מינוס שלושים וחמש.',
      btn: 'המשך ←', win: 'נכון. מינוס שבע ועוד חמש נותן מינוס שתיים, ומכפלתם מינוס שלושים וחמש.',
      wrongSay: 'מכפלה שלילית דורשת סימנים מנוגדים. גודל המספר השלילי צריך להיות גדול יותר כדי שהסכום יהיה שלילי.',
      opts: [
        { t: m('(x + 7)(x − 5)'), f: 'המכפלה של הקבועים היא מינוס שלושים וחמש, אבל ' + m('7 − 5 = 2') + '. מתקבל ' + m('x² + 2x − 35') + '.' },
        { t: m('(x − 7)(x − 5)'), f: 'שני שליליים נותנים קבוע חיובי: ' + m('(−7)·(−5) = 35') + '. הפתיחה היא ' + m('x² − 12x + 35') + '.' },
        { t: m('(x − 7)(x + 5)'), c: true, f: 'נכון: ' + m('−7 + 5 = −2') + ' ו־' + m('(−7)·5 = −35') + '. לכן הפתיחה היא ' + m('x² − 2x − 35') + '.' },
        { t: m('(x − 1)(x + 35)'), f: 'המכפלה נכונה, אך ' + m('−1 + 35 = 34') + '. הפתיחה היא ' + m('x² + 34x − 35') + ', לא הביטוי המקורי.' }
      ],
      hints: ['מצאו זוגות של גורמים של שלושים וחמש, והציבו בכל זוג סימנים מנוגדים.', 'הזוג שבע וחמש נבדל בשתיים. כדי לקבל מינוס שתיים, שבע צריך לקבל סימן מינוס.']
    },
    {
      mode: 'quiz', tA: 'שלושה איברים אינם תמיד ריבוע', sub: 'איזה מסלול ופירוק מתאימים ל־' + m('x² − 6x + 8') + '?',
      tip: 'ריבוע עם איבר אמצעי מינוס שש איקס היה דורש קבוע תשע. כאן הקבוע שמונה, לכן בדקו זוג סכום ומכפלה.',
      btn: 'לסיכום ←', win: 'נכון. מינוס שתיים ומינוס ארבע נותנים סכום מינוס שש ומכפלה שמונה.',
      wrongSay: 'אל תזהו ריבוע לפי האיבר האמצעי בלבד. האיבר הקבוע צריך להתאים בדיוק.',
      opts: [
        { t: 'טרינום: ' + m('(x − 2)(x − 4)'), c: true, f: 'נכון: ' + m('−2 + (−4) = −6') + ' ו־' + m('(−2)·(−4) = 8') + '. כל שלושת האיברים חוזרים בפתיחה.' },
        { t: 'ריבוע דו־איבר: ' + m('(x − 3)²'), f: 'האיבר האמצעי מתאים, אבל ' + m('(x − 3)² = x² − 6x + 9') + '. הקבוע תשע ולא שמונה.' },
        { t: 'הפרש ריבועים: ' + m('(x − √8)(x + √8)'), f: 'גורמים צמודים נותנים ' + m('x² − 8') + '. האיבר האמצעי מתבטל והקבוע שלילי, בעוד שבמקור הקבוע חיובי.' },
        { t: 'טרינום: ' + m('(x − 1)(x − 8)'), f: 'המכפלה נכונה, אבל ' + m('−1 + (−8) = −9') + '. הפתיחה היא ' + m('x² − 9x + 8') + '.' }
      ],
      hints: ['הקבוע חיובי והסכום שלילי. לזוג השלמים המבוקש צריכים להיות שני סימני מינוס.', 'בדקו את הזוג שתיים וארבע: מכפלה שמונה וסכום שש, ואז התאימו את שני הסימנים.']
    },
    {
      mode: 'finish', tA: 'בחרתם מסלול ופירקתם', sub: 'ריבוע דורש איבר אמצעי מתאים; צמודים מבטלים אותו; טרינום דורש גם סכום וגם מכפלה.',
      tip: 'כל הכבוד. בכל פירוק פותחים בחזרה ובודקים את כל האיברים, ולא רק את הראשון והאחרון.',
      cue: 'אפשר לשחק שוב ולתרגל את הבחירה', btn: 'שחקו שוב ↻',
      finalLead: 'הזהויות תקפות למספרים ממשיים. כלל סכום ומכפלה כאן מתייחס לטרינום שמקדם האיבר הריבועי בו אחת:',
      formula: m('a² ± 2ab + b² = (a ± b)²') + ' · ' + m('a² − b² = (a − b)(a + b)') + ' · ' + m('x² + (p + q)x + pq = (x + p)(x + q)')
    }
  ];

  window.NoamGame.boot({
    slug: 'trinomial-identities-factorization-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זיהוי ריבוע דו־איבר', math: '9z² − 30z + 25 = (3z − 5)²' },
      { step: 4, name: 'בחירת מסלול הפרש ריבועים', math: '16t² − 81 = (4t − 9)(4t + 9)' },
      { step: 6, name: 'טרינום עם סימנים מנוגדים', math: 'x² − 2x − 35 = (x − 7)(x + 5)' },
      { step: 7, name: 'הבחנה בין טרינום לריבוע', math: 'x² − 6x + 8 = (x − 2)(x − 4)' }
    ]
  });
}());
