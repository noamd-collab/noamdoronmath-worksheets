/** נושא 41: גורם משותף בלבד — קבוצות, חיתוך גורמי אות ובדיקת פילוג. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, GOOD = '#17633c', BAD = '#a12525', MUTED = '#475569';
  var FACTORS = [1, 2, 3, 6];
  var POWERS = ['', '', '²', '³', '⁴'];

  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function mathText(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + (size || 20) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function hebText(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function monomial(c, x, y) {
    var letters = (x ? 'x' + POWERS[x] : '') + (y ? 'y' + POWERS[y] : '');
    return (c === 1 && letters ? '' : String(c)) + letters;
  }
  function handleMarkup(id, y, max, name) {
    var rail = '<line x1="62" y1="' + y + '" x2="340" y2="' + y + '" stroke="' + PAL.line + '" stroke-width="6" stroke-linecap="round"/>';
    for (var k = 0; k <= max; k++) {
      rail += '<circle cx="' + (62 + 278 * k / max) + '" cy="' + y + '" r="4" fill="' + PAL.ink + '"/>';
    }
    return rail + '<g class="cfHandle" id="' + id + '" tabindex="0" role="slider" aria-label="' + name
      + ' — גרירה או חיצים לשינוי, Enter או רווח לבדיקה" aria-valuemin="0" aria-valuemax="' + max
      + '" aria-valuenow="0" aria-valuetext="טרם נבחר" transform="translate(62 ' + y + ')" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="cfDot" r="13" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function focusStyle() {
    return '<style>.cfHandle:focus-visible{outline:none}.cfHandle:focus-visible .cfDot{stroke:#b45309;stroke-width:7}</style>';
  }
  function controlMarkup(id, name) {
    return '<div class="sceneStrip"><b>' + name + '</b><div class="stepper" dir="ltr"><div class="unit">'
      + '<button id="' + id + '-minus" type="button" aria-label="הקטן: ' + name + '" style="min-width:44px;min-height:44px">−</button>'
      + '<bdi id="' + id + '-readout" class="var math" dir="ltr" aria-live="polite" style="min-width:65px">0</bdi>'
      + '<button id="' + id + '-plus" type="button" aria-label="הגדל: ' + name + '" style="min-width:44px;min-height:44px">+</button>'
      + '</div></div></div>';
  }
  /** One shared input route; scene mathematics and completion checks stay distinct. */
  function bindSlider(ctx, box, cfg) {
    var node = ctx.el(cfg.id);
    var less = box.querySelector('#' + cfg.id + '-minus');
    var more = box.querySelector('#' + cfg.id + '-plus');
    var readout = box.querySelector('#' + cfg.id + '-readout');
    function update() {
      var value = cfg.get();
      node.setAttribute('transform', 'translate(' + (62 + 278 * value / cfg.max) + ' ' + cfg.y + ')');
      node.setAttribute('aria-valuenow', String(value));
      node.setAttribute('aria-valuetext', cfg.describe(value));
      readout.textContent = cfg.display(value);
      less.disabled = value === 0;
      more.disabled = value === cfg.max;
    }
    function change(value) { cfg.set(clamp(Math.round(value), 0, cfg.max)); cfg.render(); }
    less.addEventListener('click', function () { change(cfg.get() - 1); });
    more.addEventListener('click', function () { change(cfg.get() + 1); });
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (delta) { event.preventDefault(); change(cfg.get() + delta); }
      else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); change(event.key === 'Home' ? 0 : cfg.max);
      } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); cfg.check(); }
    });
    ctx.drag(node, {
      move: function (x) { change((x - 62) * cfg.max / 278); },
      end: function () { cfg.check(); }
    });
    ctx.register(cfg.id, node);
    return update;
  }
  function actionButton(ctx, id, label, onClick) {
    var buttonNode = ctx.button(label, onClick, { id: id, target: id });
    buttonNode.style.minHeight = '48px';
    buttonNode.style.minWidth = '44px';
    buttonNode.style.maxWidth = '100%';
    buttonNode.setAttribute('aria-label', label);
    return buttonNode;
  }
  function statusRegion(ctx) {
    ctx.el('sceneNote').setAttribute('role', 'status');
    ctx.el('sceneNote').setAttribute('aria-live', 'polite');
  }

  /** Scene 1: partition both coefficient bars into the same number of groups. */
  function coefficientScene(ctx) {
    var level = 0, finished = false, syncInput;
    var box = ctx.extra(controlMarkup('cfGroups', 'מספר קבוצות שוות: 1, 2, 3 או 6'));
    ctx.draw(focusStyle() + mathText(201, 27, '18x + 30', 26, PAL.dark)
      + hebText(201, 53, 'אותו מספר קבוצות בשני פסי המקדמים')
      + '<g id="cfPartitions"></g>'
      + '<text id="cfGrouping" x="201" y="219" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="23" fill="' + PAL.main + '"></text>'
      + hebText(201, 250, 'הפס העליון מונה יחידות x; התחתון יחידות 1', 12, MUTED)
      + handleMarkup('cfGroups', 300, 3, 'מספר הקבוצות השוות')
      + mathText(62, 341, '1', 16) + mathText(155, 341, '2', 16)
      + mathText(247, 341, '3', 16) + mathText(340, 341, '6', 16));
    function render() {
      var g = FACTORS[level], drawing = '';
      [18, 30].forEach(function (n, row) {
        var barY = row === 0 ? 84 : 149;
        var width = row === 0 ? 180 : 300;
        for (var j = 0; j < g; j++) {
          var piece = width / g, left = 46 + j * piece;
          drawing += '<rect x="' + left + '" y="' + barY + '" width="' + piece + '" height="44" fill="'
            + (row === 0 ? PAL.soft : '#fdf0d8') + '" stroke="' + PAL.ink + '" stroke-width="1.5"/>'
            + mathText(left + piece / 2, barY + 29, String(n / g), 17);
        }
        drawing += mathText(363, barY + 28, row === 0 ? 'x' : '1', 19);
      });
      ctx.el('cfPartitions').innerHTML = drawing;
      ctx.el('cfGrouping').textContent = g + '(' + (18 / g) + 'x + ' + (30 / g) + ')';
      if (syncInput) syncInput();
      ctx.caption(m('18x + 30 = ' + g + '(' + (18 / g) + 'x + ' + (30 / g) + ')'));
      if (!finished) ctx.note(g === 6 ? 'בכל קבוצה יש ' + m('3x + 5') + '. פתח בחזרה כדי לבדוק את שני האיברים.'
        : 'החלוקה שקולה, אבל אפשר להוציא גורם מספרי גדול יותר. חפש את המחלק המשותף החיובי הגדול ביותר.');
    }
    function check() {
      if (finished) return;
      var g = FACTORS[level];
      if (g !== 6) {
        ctx.note('זה גורם משותף תקין, אך לא הגדול ביותר: ' + m('18 = 6 · 3') + ' וגם ' + m('30 = 6 · 5') + '. הגדל את מספר הקבוצות.');
        ctx.sfx('error'); return;
      }
      // Completion follows mathematical verification, never an animation callback.
      if (g * (18 / g) !== 18 || g * (30 / g) !== 30) return;
      finished = true;
      ctx.caption(m('6(3x + 5) = 6 · 3x + 6 · 5 = 18x + 30'));
      ctx.note('נבדקו שני האיברים: ' + m('6 · 3x = 18x') + ' ו־' + m('6 · 5 = 30') + '. בתוך הסוגריים המקדמים 3 ו־5 אינם חולקים מחלק חיובי גדול מ־1.', 'good');
      ctx.sfx('correct'); ctx.solved();
      ctx.say('מעולה. הוצאת גורם מספרי בלי לאבד אף איבר.', { mood: 'happy', attn: true });
    }
    syncInput = bindSlider(ctx, box, {
      id: 'cfGroups', y: 300, max: 3, get: function () { return level; },
      set: function (n) { if (!finished) level = n; },
      display: function (n) { return 'g = ' + FACTORS[n]; },
      describe: function (n) { return FACTORS[n] + ' קבוצות שוות; גורם מספרי ' + FACTORS[n]; }, render: render, check: check
    });
    actionButton(ctx, 'cfGroupsCheck', 'פתח ובדוק את שני האיברים', check);
    render(); statusRegion(ctx);
  }

  /** Scene 3: intersection of three multiplicative rows, not sum/product pairing. */
  function monomialScene(ctx) {
    var numberLevel = 0, xPower = 0, yPower = 0, finished = false;
    var syncNumber, syncX, syncY;
    var terms = [{ c: 12, x: 3, y: 2 }, { c: 18, x: 2, y: 3 }, { c: 6, x: 2, y: 2 }];
    var box = ctx.extra('<div style="display:grid;gap:8px;width:100%">'
      + controlMarkup('cfNumber', 'המחלק החיובי של המקדמים')
      + controlMarkup('cfX', 'מספר גורמי x המשותפים')
      + controlMarkup('cfY', 'מספר גורמי y המשותפים') + '</div>');
    var drawing = focusStyle() + hebText(201, 24, 'כל שורה היא מכפלה; הצבע מסמן גורמים שהוצאו', 12, MUTED)
      + '<g id="cfFactorRows"></g>'
      + '<text id="cfRemainder" x="201" y="215" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="18" fill="' + PAL.main + '"></text>'
      + '<text id="cfOutside" x="201" y="246" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="23" fill="' + PAL.dark + '"></text>'
      + hebText(201, 275, 'מחלק מקדמים: 1, 2, 3 או 6') + handleMarkup('cfNumber', 314, 3, 'המחלק של כל המקדמים')
      + hebText(201, 365, 'גורמי x בחוץ: 0 עד 3') + handleMarkup('cfX', 401, 3, 'מספר גורמי x בחוץ')
      + hebText(201, 452, 'גורמי y בחוץ: 0 עד 3') + handleMarkup('cfY', 488, 3, 'מספר גורמי y בחוץ');
    ctx.draw(drawing);
    function validFactor() { return xPower <= 2 && yPower <= 2; }
    function render() {
      var g = FACTORS[numberLevel], rowsMarkup = '';
      terms.forEach(function (term, row) {
        var y = 48 + row * 49, selected = validFactor();
        rowsMarkup += '<rect x="15" y="' + y + '" width="372" height="43" rx="9" fill="#fff" stroke="' + PAL.line + '"/>'
          + mathText(32, y + 29, row === 1 ? '−' : '+', 18)
          + mathText(75, y + 29, String(term.c), 22, numberLevel ? GOOD : PAL.ink);
        var column = 0;
        for (var a = 0; a < term.x; a++, column++) {
          var selectedX = a < xPower;
          rowsMarkup += '<rect x="' + (110 + column * 43) + '" y="' + (y + 5) + '" width="36" height="33" rx="6" fill="' + (selectedX ? '#dff2e6' : PAL.soft) + '"/>'
            + mathText(128 + column * 43, y + 29, 'x', 20, selectedX ? GOOD : PAL.ink);
        }
        for (var b = 0; b < term.y; b++, column++) {
          var selectedY = b < yPower;
          rowsMarkup += '<rect x="' + (110 + column * 43) + '" y="' + (y + 5) + '" width="36" height="33" rx="6" fill="' + (selectedY ? '#dff2e6' : '#fdf0d8') + '"/>'
            + mathText(128 + column * 43, y + 29, 'y', 20, selectedY ? GOOD : PAL.ink);
        }
        if (!selected) rowsMarkup += '<rect x="15" y="' + y + '" width="372" height="43" rx="9" fill="none" stroke="' + BAD + '" stroke-width="2"/>';
      });
      ctx.el('cfFactorRows').innerHTML = rowsMarkup;
      var outside = monomial(g, xPower, yPower);
      ctx.el('cfOutside').textContent = 'G = ' + outside;
      if (validFactor()) {
        var inside = monomial(12 / g, 3 - xPower, 2 - yPower) + ' − '
          + monomial(18 / g, 2 - xPower, 3 - yPower) + ' + ' + monomial(6 / g, 2 - xPower, 2 - yPower);
        ctx.el('cfRemainder').textContent = outside + '(' + inside + ')';
        ctx.caption(m('12x³y² − 18x²y³ + 6x²y² = ' + outside + '(' + inside + ')'));
      } else {
        ctx.el('cfRemainder').textContent = '';
        ctx.caption('אין גורם כזה בכל שורה; נשארים כאן עם חזקות שלמות שאינן שליליות.');
      }
      if (syncNumber) syncNumber(); if (syncX) syncX(); if (syncY) syncY();
      if (!finished) {
        if (xPower > 2 || yPower > 2) ctx.note('לא ניתן להוציא שלושה גורמי אות: בשורה השלישית יש רק שני גורמי x ושני גורמי y. הקטן את החזקה.');
        else ctx.note('בחר גורם שמופיע בכל שלוש המכפלות: מחלק המקדמים הגדול ביותר, והחזקה הקטנה ביותר של כל אות. אחר כך בדוק.');
      }
    }
    function check() {
      if (finished) return;
      if (!validFactor()) {
        ctx.note('חזקה שלוש אינה משותפת לכל האיברים. המינימום של חזקות x הוא 2, וגם המינימום של חזקות y הוא 2.'); ctx.sfx('error'); return;
      }
      if (numberLevel !== 3 || xPower !== 2 || yPower !== 2) {
        ctx.note('הפירוק הנוכחי שקול, אבל עדיין אפשר להוציא יותר. המחלק המשותף הגדול ביותר של 12, 18 ו־6 הוא 6; שתי אותיות מכל סוג מופיעות בכל שורה.'); ctx.sfx('error'); return;
      }
      finished = true;
      ctx.caption(m('12x³y² − 18x²y³ + 6x²y² = 6x²y²(2x − 3y + 1)'));
      ctx.note('בדיקת כל שורה: ' + m('6x²y² · 2x = 12x³y²') + '; ' + m('6x²y² · (−3y) = −18x²y³') + '; ' + m('6x²y² · 1 = 6x²y²') + '. אלה זהויות לכל x ו־y ממשיים, גם אם אחת האותיות שווה לאפס.', 'good');
      ctx.sfx('correct'); ctx.solved();
      ctx.say('מצוין. שמרת גם על סימן המינוס וגם על האיבר שהפך לאחת.', { mood: 'happy', attn: true });
    }
    syncNumber = bindSlider(ctx, box, {
      id: 'cfNumber', y: 314, max: 3, get: function () { return numberLevel; },
      set: function (n) { if (!finished) numberLevel = n; }, display: function (n) { return String(FACTORS[n]); },
      describe: function (n) { return 'מחלק המקדמים: ' + FACTORS[n]; }, render: render, check: check
    });
    syncX = bindSlider(ctx, box, {
      id: 'cfX', y: 401, max: 3, get: function () { return xPower; },
      set: function (n) { if (!finished) xPower = n; }, display: function (n) { return n ? 'x' + POWERS[n] : '1'; },
      describe: function (n) { return n + ' גורמי x בחוץ'; }, render: render, check: check
    });
    syncY = bindSlider(ctx, box, {
      id: 'cfY', y: 488, max: 3, get: function () { return yPower; },
      set: function (n) { if (!finished) yPower = n; }, display: function (n) { return n ? 'y' + POWERS[n] : '1'; },
      describe: function (n) { return n + ' גורמי y בחוץ'; }, render: render, check: check
    });
    actionButton(ctx, 'cfMonomialCheck', 'בדוק את הגורם ואת שלוש המכפלות', check);
    render(); statusRegion(ctx);
  }

  /** Scene 5: repair the unit term, then distribute along every signed branch. */
  function signedDistributionScene(ctx) {
    var constant = 0, repaired = false, opened = 0, finished = false, syncConstant;
    var box = ctx.extra(controlMarkup('cfUnit', 'האיבר האחרון בתוך הסוגריים: 0, 1 או 2'));
    ctx.draw(focusStyle() + mathText(201, 27, '−8x³ + 12x² − 4x', 25, PAL.dark)
      + hebText(201, 54, 'מתקנים איבר חסר, ואז פותחים כל ענף')
      + '<rect x="14" y="161" width="86" height="52" rx="12" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
      + mathText(57, 194, '−4x', 25, PAL.dark)
      + '<path d="M100 187 L119 187 L119 97 L140 97 M119 187 L140 187 M119 187 L119 277 L140 277" fill="none" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<g id="cfBranches"></g>'
      + '<text id="cfSignedFormula" x="201" y="339" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="24" fill="' + PAL.main + '"></text>'
      + hebText(201, 369, 'גרור את הסמן או שנה בכפתורים ובחיצים; Enter לבדיקה', 12, MUTED)
      + handleMarkup('cfUnit', 415, 2, 'האיבר האחרון בתוך הסוגריים')
      + mathText(62, 458, '0', 17) + mathText(201, 458, '1', 17) + mathText(340, 458, '2', 17));
    function render() {
      var branchesMarkup = '';
      ['2x²', '−3x', String(constant)].forEach(function (insideTerm, i) {
        var y = 75 + 90 * i, visited = opened > i;
        var product = ['−8x³', '12x²', constant === 0 ? '0' : constant === 1 ? '−4x' : '−8x'][i];
        branchesMarkup += '<rect x="140" y="' + y + '" width="86" height="44" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
          + mathText(183, y + 29, insideTerm, 21)
          + '<line x1="226" y1="' + (y + 22) + '" x2="253" y2="' + (y + 22) + '" stroke="' + PAL.main + '" stroke-width="3"/>'
          + '<rect x="253" y="' + y + '" width="135" height="44" rx="10" fill="' + (visited ? '#dff2e6' : '#fff') + '" stroke="' + (visited ? GOOD : PAL.line) + '" stroke-width="2"/>'
          + mathText(320, y + 29, visited ? product : '?', 21, visited ? GOOD : MUTED);
      });
      ctx.el('cfBranches').innerHTML = branchesMarkup;
      ctx.el('cfSignedFormula').textContent = '−4x(2x² − 3x + ' + constant + ')';
      if (syncConstant) syncConstant();
      ctx.caption('הגורם בחוץ חייב להכפיל את כל שלושת האיברים.');
      if (!repaired) ctx.note('באיבר האחרון המקורי יש בדיוק את הגורם שהוצאנו. איזו מכפלה תחזיר ' + m('−4x') + '? תקן את המספר בתוך הסוגריים ובדוק.');
      openButton.disabled = !repaired || finished;
      openButton.setAttribute('aria-label', finished ? 'שלושת הענפים נבדקו' : 'פתח ובדוק את ענף ' + (opened + 1) + ' מתוך 3');
    }
    function check() {
      if (repaired) return;
      if (constant !== 1) {
        ctx.note(constant === 0 ? 'אפס משמיט את האיבר האחרון: ' + m('−4x · 0 = 0') + ', ולא ' + m('−4x') + '.'
          : 'שתיים מכפילה את האיבר האחרון: ' + m('−4x · 2 = −8x') + '. כדי לשמור עליו צריך אחת.');
        ctx.sfx('error'); return;
      }
      repaired = true; render();
      ctx.note('האיבר החסר הוא 1, כי ' + m('−4x · 1 = −4x') + '. עכשיו פתח את שלושת הענפים, אחד אחרי השני.', 'good');
      ctx.sfx('correct');
    }
    syncConstant = bindSlider(ctx, box, {
      id: 'cfUnit', y: 415, max: 2, get: function () { return constant; },
      set: function (n) { if (!repaired) constant = n; }, display: function (n) { return String(n); },
      describe: function (n) { return 'האיבר האחרון בסוגריים: ' + n; }, render: render, check: check
    });
    actionButton(ctx, 'cfUnitCheck', 'בדוק את תיקון האיבר האחרון', check);
    var openButton = actionButton(ctx, 'cfOpenBranch', 'פתח ובדוק את הענף הבא', function () {
      if (!repaired || finished) return;
      opened += 1;
      if (opened === 3) finished = true;
      render();
      var reasons = [m('−4x · 2x² = −8x³') + ': שלילי כפול חיובי הוא שלילי.',
        m('−4x · (−3x) = 12x²') + ': שלילי כפול שלילי הוא חיובי.',
        m('−4x · 1 = −4x') + ': כשהאיבר שווה לגורם, נשארת 1 בסוגריים.'];
      ctx.note('ענף ' + opened + ' נבדק: ' + reasons[opened - 1], 'good');
      if (finished) {
        ctx.caption(m('−4x(2x² − 3x + 1) = −8x³ + 12x² − 4x'));
        ctx.sfx('correct'); ctx.solved();
        ctx.say('כל שלושת הענפים חזרו למקור. הסימנים ואחת בסוגריים נשמרו.', { mood: 'happy', attn: true });
      } else ctx.sfx('click');
    });
    render(); statusRegion(ctx);
  }

  var steps = [
    {
      mode: 'intro', tA: 'גורם משותף — מוציאים עם אליהו',
      sub: 'מוצאים מה מכפיל כל איבר, מוציאים אותו החוצה ובודקים שלא אבד דבר.',
      tip: 'שלום, אני אליהו. גורם משותף חייב להופיע בכל איבר. נוציא מספרים ואותיות, ונפתח בחזרה כדי לבדוק.',
      emoji: '🔧', eq: m('18x + 30 = 6(3x + 5)'),
      note: 'נתרגל גורם מספרי וגורם אלגברי, סימנים ואיבר שנותר ממנו 1. כאן לא מפרקים טרינום ולא פותרים משוואות.',
      cue: 'מסכום למכפלה — בלי לשנות את הביטוי', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שני פסים, אותו מספר קבוצות',
      sub: 'חלק את שני המקדמים בגרירה, בכפתורי פלוס ומינוס או בחיצים. Enter או רווח פותחים ובודקים.',
      tip: 'אלה פסי ספירה, לא אורכי צלעות. בכל קבוצה חייבים להיות מספרים שלמים של יחידות x ושל יחידות 1.',
      aspect: [W, 357], alt: 'פס עם 18 יחידות איקס ופס עם 30 יחידות אחת מחולקים לאותו מספר קבוצות: אחת, שתיים, שלוש או שש. הסמן בגרירה ובמקלדת ובקרות גלויות משנים את החלוקה.',
      cue: 'מצא את המחלק החיובי המשותף הגדול ביותר ופתח בחזרה', cueDone: 'שני האיברים נשמרו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cfGroups', text: 'הגדל את מספר הקבוצות ובדוק אם כל קבוצה נשארת שלמה.' }, setup: coefficientScene
    },
    {
      mode: 'quiz', tA: 'הגורם המספרי הגדול ביותר',
      sub: 'איזה פירוק של ' + m('24t + 36') + ' מוציא את הגורם המספרי החיובי הגדול ביותר ומשאיר מקדמים שלמים?',
      tip: 'גם גורם קטן יותר עשוי לתת פירוק שקול. כאן מחפשים את המחלק המשותף הגדול ביותר.',
      btn: 'המשך ←', win: 'נכון. 12 הוא המחלק המשותף הגדול ביותר של 24 ו־36.',
      wrongSay: 'בדוק גם את גודל הגורם וגם את המכפלה של כל איבר בסוגריים.',
      opts: [
        { t: m('6(4t + 6)'), f: 'זה שקול למקור: ' + m('6 · 4t = 24t') + ' ו־' + m('6 · 6 = 36') + '. אבל 4 ו־6 חולקים גורם 2, ולכן הגורם 6 אינו הגדול ביותר.' },
        { t: m('12(2t + 36)'), f: 'האיבר הראשון נכון, אבל ' + m('12 · 36 = 432') + ', לא 36. חייבים לחלק גם את האיבר הקבוע בגורם שהוצאנו.' },
        { t: m('12(2t + 3)'), c: true, f: 'נכון: ' + m('24 = 12 · 2') + ' ו־' + m('36 = 12 · 3') + '. המקדמים 2 ו־3 אינם חולקים גורם חיובי גדול מ־1.' },
        { t: m('12(2t + 2)'), f: 'פתיחה מחזירה ' + m('24t + 24') + ', ולא ' + m('24t + 36') + '. האיבר הקבוע בתוך הסוגריים צריך להיות 3.' }
      ],
      hints: ['חפש את המחלק המשותף הגדול ביותר של 24 ו־36.', 'אחרי הוצאת 12, חלק בו כל מקדם: ' + m('24 ÷ 12 = 2') + ' ו־' + m('36 ÷ 12 = 3') + '.']
    },
    {
      mode: 'scene', tA: 'חיתוך גורמים בשלוש מכפלות',
      sub: 'גרור את שלושת הסמנים, השתמש בכפתורים או בחיצים. Enter או רווח בודקים את כל הגורם.',
      tip: 'כל שורה מוצגת כמכפלה של מקדם וגורמי אות. הגורם בחוץ צריך להתאים לשלוש השורות; הסימן נשאר עם האיבר.',
      aspect: [W, 534], alt: 'שלוש מכפלות: 12 איקס בחזקת שלוש וואי בריבוע; מינוס 18 איקס בריבוע וואי בחזקת שלוש; 6 איקס בריבוע וואי בריבוע. גורמי אות מסומנים כשמוציאים אותם, והביטוי הנותר מתעדכן. שלושה סמנים נגישים למקדם ולחזקות.',
      cue: 'הוצא 6 ושני גורמי x ושני גורמי y; בדוק כל איבר', cueDone: 'הגורם משותף לכל שלוש השורות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cfMonomialCheck', text: 'המחלק הגדול ביותר של המקדמים והחזקה הקטנה ביותר של כל אות נותנים את הגורם המשותף.' }, setup: monomialScene
    },
    {
      mode: 'quiz', tA: 'אותיות: לוקחים את החזקה הקטנה',
      sub: 'בחר פירוק של ' + m('20a³b² − 30a²b⁴') + ' עם הגורם המונומי החיובי הגדול ביותר; החזקות בסוגריים שלמות ואינן שליליות.',
      tip: 'המחלק המשותף הגדול ביותר של המקדמים הוא 10. עבור כל אות, בדוק איזו חזקה נמצאת בשני האיברים.',
      btn: 'המשך ←', win: 'נכון. הגורם הוא 10 כפול a בריבוע כפול b בריבוע.',
      wrongSay: 'פתח בחזרה ובדוק כל חזקה. גורם משותף אינו יכול לכלול יותר גורמי אות מאלה שבאיבר כלשהו.',
      opts: [
        { t: m('10a²b²(2a − 3b²)'), c: true, f: 'נכון: ' + m('10a²b² · 2a = 20a³b²') + ' ו־' + m('10a²b² · (−3b²) = −30a²b⁴') + '. לוקחים את המינימום 2 בכל אחת משתי האותיות.' },
        { t: m('10ab²(2a² − 3ab²)'), f: 'זה פירוק שקול, אך לא מוציא את הגורם הגדול ביותר: נשאר גורם a משותף בתוך הסוגריים. אפשר להוציא גם אותו.' },
        { t: m('10a²b²(2a − 3b)'), f: 'האיבר השני בפתיחה הוא ' + m('−30a²b³') + ', לא ' + m('−30a²b⁴') + '. צריך להשאיר b בריבוע בסוגריים.' },
        { t: m('10a²b³(2a − 3b)'), f: 'בפתיחה האיבר הראשון הוא ' + m('20a³b³') + ', לא ' + m('20a³b²') + '. אי אפשר להוציא b בחזקת שלוש כשבאיבר הראשון יש רק שני גורמי b.' }
      ],
      hints: ['ל־a יש חזקות 3 ו־2; ל־b יש חזקות 2 ו־4. בכל אות בחר את הקטנה.', 'הוצא ' + m('10a²b²') + '. באיבר הראשון נשאר 2a, ובשני נשאר מינוס 3 כפול b בריבוע.']
    },
    {
      mode: 'scene', tA: 'אחת בסוגריים ושלושה ענפי כפל',
      sub: 'תקן בגרירה, בכפתורים או בחיצים; Enter או רווח בודקים. אחר כך הפעל את כפתור פתיחת הענף שלוש פעמים.',
      tip: 'הפעם מוציאים גורם שלילי. כל סימן בתוך הסוגריים צריך להחזיר את הסימן המקורי אחרי הכפל.',
      aspect: [W, 477], alt: 'הביטוי מינוס 8 איקס בחזקת שלוש ועוד 12 איקס בריבוע פחות 4 איקס. גורם מינוס 4 איקס מתפצל לשלושה ענפי כפל: 2 איקס בריבוע, מינוס 3 איקס ואיבר אחרון הניתן לתיקון. כל תוצאת כפל נחשפת בכפתור.',
      cue: 'תקן את האיבר האחרון ובדוק את כל שלושת הענפים', cueDone: 'אף איבר לא נעלם. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cfUnit', text: 'איזה מספר כפול מינוס 4x מחזיר בדיוק מינוס 4x?' }, setup: signedDistributionScene
    },
    {
      mode: 'quiz', tA: 'מוציאים מינוס חמש',
      sub: 'איזו מכפלה מתקבלת מהוצאת הגורם ' + m('−5') + ' מתוך ' + m('−15z² + 10z − 5') + '?',
      tip: 'כאשר הגורם בחוץ שלילי, בדוק את הסימן של כל איבר בסוגריים. האיבר האחרון אינו נעלם.',
      btn: 'המשך ←', win: 'בדיוק. מינוס חמש מכפיל את כל שלושת האיברים ומחזיר את הסימנים המקוריים.',
      wrongSay: 'חלק כל איבר במינוס חמש, ואז כפל בחזרה — גם את האיבר הקבוע.',
      opts: [
        { t: m('−5(3z² + 2z + 1)'), f: 'פתיחה נותנת ' + m('−15z² − 10z − 5') + '. האיבר האמצעי צריך להיות חיובי במקור, לכן הוא שלילי בתוך הסוגריים.' },
        { t: m('−5(3z² − 2z + 1)'), c: true, f: 'נכון: ' + m('−5 · 3z² = −15z²') + ', ' + m('−5 · (−2z) = 10z') + ', ' + m('−5 · 1 = −5') + '.' },
        { t: m('−5(3z² − 2z)'), f: 'זה מחזיר רק ' + m('−15z² + 10z') + '. האיבר מינוס חמש נעלם; צריך להוסיף 1 בסוגריים.' },
        { t: m('5(3z² − 2z + 1)'), f: 'פתיחה נותנת ' + m('15z² − 10z + 5') + ', ההפך בסימן מכל הביטוי המקורי. גם הגורם בחוץ שגוי: התבקש מינוס חמש.' }
      ],
      hints: ['חיובי חלקי שלילי הוא שלילי; שלילי חלקי שלילי הוא חיובי.', 'המקדמים בתוך הסוגריים הם ' + m('3, −2, 1') + '. כפל כל אחד במינוס חמש.']
    },
    {
      mode: 'quiz', tA: 'בדיקת סיום: שלושה איברים נשמרים',
      sub: 'איזו שורה גם שקולה ל־' + m('8p²q + 12pq² + 4pq') + ' וגם מוציאה את הגורם המונומי החיובי הגדול ביותר?',
      tip: 'כל האיברים כוללים 4pq. כשהאיבר האחרון שווה לגורם עצמו, נשאר ממנו 1 בסוגריים.',
      btn: 'לסיכום ←', win: 'נכון. הוצאת את כל הגורם המשותף, ושמרת על שלושת האיברים בעזרת 1 בסוגריים.',
      wrongSay: 'פתח את כל המכפלה. האם קיבלת בדיוק שלושה איברים? האם נשאר גורם משותף בפנים?',
      opts: [
        { t: m('4pq(2p + 3q)'), f: 'פתיחה נותנת רק ' + m('8p²q + 12pq²') + '. חסר האיבר ' + m('4pq') + ', ולכן צריך 1 נוסף בסוגריים.' },
        { t: m('4p(2pq + 3q² + q)'), f: 'זה שקול למקור: כל המכפלות נכונות. אבל q עדיין משותף לכל האיברים בסוגריים, ולכן הגורם 4p אינו הגדול ביותר.' },
        { t: m('4pq(2p + 3q + 4pq)'), f: 'האיבר האחרון בפתיחה הוא ' + m('16p²q²') + ', לא ' + m('4pq') + '. האיבר שנותר אחרי הוצאת הגורם הוא 1, לא הגורם עצמו.' },
        { t: m('4pq(2p + 3q + 1)'), c: true, f: 'נכון: ' + m('4pq · 2p = 8p²q') + '; ' + m('4pq · 3q = 12pq²') + '; ' + m('4pq · 1 = 4pq') + '. המקדמים 2, 3 ו־1 אינם חולקים גורם גדול מ־1, ואין אות שמשותפת לכל האיברים בפנים.' }
      ],
      hints: ['המחלק המשותף הגדול ביותר של 8, 12 ו־4 הוא 4; לפחות p אחד ו־q אחד נמצאים בכל איבר.', 'אחרי הוצאת ' + m('4pq') + ', שלושת האיברים שנותרו הם ' + m('2p, 3q, 1') + '.']
    },
    {
      mode: 'finish', tA: 'גורם משותף — כל איבר נשמר',
      sub: 'מצאת מחלק מקדמים, בחרת חזקות משותפות, שמרת על סימנים ופתחת בחזרה.',
      tip: 'כל הכבוד. גורם משותף נמצא בכל איבר; פירוק נכון הוא זהות שנבדקת בחוק הפילוג.',
      cue: 'אפשר לחזור ולתרגל', btn: 'שחק שוב ↻',
      finalLead: 'מוציאים גורם מכל האיברים; אם איבר שווה לגורם, נשארת 1. הזהויות תקפות לכל ערכי האותיות הממשיים:',
      formula: m('GA + GB + GC = G(A + B + C)') + ' · ' + m('6x²y²(2x − 3y + 1) = 12x³y² − 18x²y³ + 6x²y²')
    }
  ];

  window.NoamGame.boot({
    slug: 'common-factor-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'הוצאת גורם מספרי גדול ביותר', math: '24t + 36 = 12(2t + 3)' },
      { step: 4, name: 'זיהוי גורם אלגברי וחזקות משותפות', math: '10a²b²(2a − 3b²)' },
      { step: 6, name: 'שמירת סימנים בגורם שלילי', math: '−5(3z² − 2z + 1)' },
      { step: 7, name: 'שמירת כל איבר ובדיקת פילוג', math: '4pq(2p + 3q + 1)' }
    ]
  });
}());
