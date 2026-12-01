/** נושא 43: פירוק מלא, מכפלה אפס ושבר עם תחום מקורי. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, GOOD = '#166534', WARM = '#b45309';

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(n))); }
  function signed(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function mathText(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="ltr" text-anchor="middle" font-family="Secular One,sans-serif" font-size="'
      + (size || 21) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function hebText(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="rtl" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="700" font-size="'
      + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function box(x, y, width, height, colour) {
    return '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height
      + '" rx="12" fill="#fff" stroke="' + (colour || PAL.line) + '" stroke-width="2"/>';
  }
  function focusStyle() {
    return '<style>.cf-handle:focus-visible{outline:none}.cf-handle:focus-visible .cf-dot{stroke:#c2410c;stroke-width:6}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #c2410c;outline-offset:3px}</style>';
  }
  function handle(id, label, lo, hi) {
    return '<g class="cf-handle" id="' + id + '" tabindex="0" role="slider" aria-label="' + label
      + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + lo
      + '" aria-valuetext="מוכן להזזה" style="cursor:grab"><circle r="40" fill="transparent"/>'
      + '<circle class="cf-dot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function control(ctx, id, label, act, ghost) {
    var b = ctx.button(label, act, { id: id, ghost: !!ghost, target: id });
    b.style.minWidth = '44px'; b.style.minHeight = '48px';
    b.style.maxWidth = '100%'; b.style.whiteSpace = 'normal';
    b.setAttribute('aria-label', label);
    return b;
  }
  function sliderKeys(node, get, set, check, lo, hi) {
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (delta) { event.preventDefault(); set(get() + delta); }
      else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); set(event.key === 'Home' ? lo : hi);
      } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
    });
  }
  function solved(ctx, message) {
    ctx.note(message, 'good'); ctx.sfx('correct'); ctx.solved();
    ctx.say('מהלך שלם: כל הגורמים נשמרו, והבדיקה חזרה אל המקור.', { mood: 'happy', attn: true });
  }

  // A factor tree keeps every intermediate quotient exact; the second split is a candidate until checked.
  function factorTree(ctx) {
    var g = 0, k = 1, done = false;
    ctx.svg.setAttribute('role', 'group');
    var factors = ['1', '3', 'x', '3x'];
    var quotients = ['3x³ − 27x', 'x³ − 9x', '3x² − 27', 'x² − 9'];
    ctx.draw(focusStyle()
      + box(60, 12, 282, 48) + mathText(201, 44, '3x³ − 27x', 26)
      + '<path d="M201 60 L85 95 M201 60 L266 95 M266 143 L212 178 M266 143 L322 178" stroke="' + PAL.line + '" stroke-width="3" fill="none"/>'
      + box(30, 95, 110, 48) + mathText(85, 125, '1', 24, PAL.main, 'cf-g-value')
      + box(164, 95, 208, 48) + mathText(268, 125, quotients[0], 21, PAL.ink, 'cf-quotient')
      + '<g id="cf-branches" opacity="0.25">' + box(150, 179, 118, 48) + box(278, 179, 112, 48)
      + mathText(209, 210, 'x − 1', 20, PAL.main, 'cf-minus-factor') + mathText(334, 210, 'x + 1', 20, PAL.main, 'cf-plus-factor') + '</g>'
      + hebText(201, 252, 'הגורם שהוצאנו מכל איבר')
      + '<line x1="65" y1="290" x2="337" y2="290" stroke="' + PAL.line + '" stroke-width="5"/>'
      + factors.map(function (value, i) { return mathText(65 + i * 272 / 3, 272, value, 17); }).join('')
      + handle('cf-common-handle', 'בחירת גורם משותף; חצים משנים, Enter או Space בודקים', 0, 3)
      + hebText(201, 344, 'פירוק נוסף: בחרו את המספר בשני הגורמים')
      + '<line x1="65" y1="382" x2="337" y2="382" stroke="' + PAL.line + '" stroke-width="5"/>'
      + [1, 2, 3, 4, 5].map(function (value, i) { return mathText(65 + i * 68, 367, String(value), 16); }).join('')
      + handle('cf-square-handle', 'המספר k בפירוק הפרש הריבועים; חצים משנים, Enter או Space בודקים', 1, 5)
      + mathText(201, 437, '(x − 1)(x + 1) = x² − 1', 19, PAL.ink, 'cf-candidate'));
    var commonHandle = ctx.el('cf-common-handle'), squareHandle = ctx.el('cf-square-handle');
    var live = ctx.extra('<div class="sceneStrip" role="status" aria-live="polite" id="cf-tree-status" style="padding:10px;overflow-wrap:anywhere"></div>');
    function render() {
      ctx.el('cf-g-value').textContent = factors[g];
      ctx.el('cf-quotient').textContent = quotients[g];
      ctx.el('cf-branches').setAttribute('opacity', g === 3 ? '1' : '0.25');
      ctx.el('cf-minus-factor').textContent = 'x − ' + k;
      ctx.el('cf-plus-factor').textContent = 'x + ' + k;
      ctx.el('cf-candidate').textContent = '(x − ' + k + ')(x + ' + k + ') = x² − ' + k * k;
      commonHandle.setAttribute('transform', 'translate(' + (65 + g * 272 / 3) + ' 290)');
      commonHandle.setAttribute('aria-valuenow', String(g));
      commonHandle.setAttribute('aria-valuetext', 'הגורם ' + factors[g] + '; בסוגריים ' + quotients[g]);
      squareHandle.setAttribute('transform', 'translate(' + (65 + (k - 1) * 68) + ' 382)');
      squareHandle.setAttribute('aria-valuenow', String(k));
      squareHandle.setAttribute('aria-valuetext', 'המספר ' + k + '; המכפלה הפנימית היא איקס בריבוע פחות ' + k * k);
      live.querySelector('#cf-tree-status').textContent = 'גורם חיצוני: ' + factors[g] + '. המספר בפירוק הבא: ' + k + '.';
      ctx.caption(m(factors[g] + '(' + quotients[g] + ') = 3x³ − 27x'));
    }
    function setG(value) { if (!done) { g = clamp(value, 0, 3); render(); } }
    function setK(value) { if (!done) { k = clamp(value, 1, 5); render(); } }
    function check() {
      if (done) return;
      if (g !== 3) {
        ctx.sfx('error'); ctx.note('השלב הראשון שקול למקור, אבל אינו מלא. הוציאו את הגורם המשותף הגדול ביותר ' + m('3x') + '; רק אז נקבל הפרש ריבועים.');
      } else if (k !== 3) {
        ctx.sfx('error'); ctx.note('המכפלה הפנימית שבניתם נותנת ' + m('x² − ' + k * k) + ', אבל צריך ' + m('x² − 9') + '. חפשו מספר שריבועו תשע.');
      } else {
        done = true;
        commonHandle.setAttribute('aria-disabled', 'true');
        squareHandle.setAttribute('aria-disabled', 'true');
        ctx.caption(m('3x³ − 27x = 3x(x² − 9) = 3x(x − 3)(x + 3)'));
        solved(ctx, 'הוצאתם ' + m('3x') + ' מכל איבר, ואז פירקתם ' + m('x² − 9') + '. בבדיקה: ' + m('3x · x² − 3x · 9 = 3x³ − 27x') + '. כל הגורמים האלגבריים כעת ליניאריים.');
      }
    }
    control(ctx, 'cf-common-less', 'גורם משותף: צעד שמאלה', function () { setG(g - 1); }, true);
    control(ctx, 'cf-common-more', 'גורם משותף: צעד ימינה', function () { setG(g + 1); });
    control(ctx, 'cf-square-less', 'הקטינו את k באחת', function () { setK(k - 1); }, true);
    control(ctx, 'cf-square-more', 'הגדילו את k באחת', function () { setK(k + 1); });
    control(ctx, 'cf-tree-check', 'בדקו שהפירוק מלא', check);
    sliderKeys(commonHandle, function () { return g; }, setG, check, 0, 3);
    sliderKeys(squareHandle, function () { return k; }, setK, check, 1, 5);
    ctx.drag(commonHandle, { move: function (x) { setG((x - 65) / 272 * 3); }, end: check });
    ctx.drag(squareHandle, { move: function (x) { setK(1 + (x - 65) / 68); }, end: check });
    render();
    ctx.note('גררו את שתי הידיות או הפעילו את הכפתורים. Tab בוחר ידית, חיצים משנים ו־Enter או Space בודקים. הענפים הם הצעת פירוק; בדקו גם את הגורם החיצוני וגם את המספר בפנים.');
  }

  // The real-valued polynomial is sampled at integer x; the full factorization proves there are no other roots.
  function zeroProduct(ctx) {
    var value = 1, found = {}, done = false, roots = [-2, 0, 2];
    ctx.svg.setAttribute('role', 'group');
    var svg = focusStyle() + mathText(201, 32, '2x³ − 8x = 2x(x − 2)(x + 2)', 22)
      + hebText(201, 56, 'כל גורם מחושב לפי ההצבה בציר');
    ['2x', 'x − 2', 'x + 2'].forEach(function (name, i) {
      svg += box(17 + i * 128, 73, 112, 74) + mathText(73 + i * 128, 101, name, 19)
        + mathText(73 + i * 128, 131, '', 23, PAL.main, 'cf-factor-' + i);
    });
    svg += '<path d="M73 147 L201 172 M201 147 L201 172 M329 147 L201 172" fill="none" stroke="' + PAL.line + '" stroke-width="3"/>'
      + box(51, 175, 300, 47) + mathText(201, 205, '', 22, PAL.ink, 'cf-product')
      + '<line x1="49" y1="265" x2="353" y2="265" stroke="' + PAL.ink + '" stroke-width="3"/>';
    for (var n = -4; n <= 4; n++) {
      var px = 49 + (n + 4) * 38;
      svg += '<line x1="' + px + '" y1="257" x2="' + px + '" y2="273" stroke="' + PAL.ink + '" stroke-width="2"/>'
        + mathText(px, 246, signed(n), 15);
    }
    roots.forEach(function (root, i) {
      svg += '<circle id="cf-root-dot-' + i + '" cx="' + (49 + (root + 4) * 38) + '" cy="265" r="7" fill="#fff" stroke="' + GOOD + '" stroke-width="3"/>'
        + box(22 + i * 128, 316, 104, 42) + mathText(74 + i * 128, 344, '…', 19, GOOD, 'cf-root-badge-' + i);
    });
    svg += handle('cf-root-handle', 'ערך x לבדיקת מכפלה אפס; חצים משנים, Enter או Space שומרים פתרון', -4, 4);
    ctx.draw(svg);
    var rootHandle = ctx.el('cf-root-handle');
    var status = ctx.extra('<div id="cf-roots-status" class="sceneStrip" role="status" aria-live="polite" style="padding:10px"></div>');
    function render() {
      var vals = [2 * value, value - 2, value + 2], product = vals[0] * vals[1] * vals[2];
      vals.forEach(function (v, i) {
        ctx.el('cf-factor-' + i).textContent = signed(v);
        ctx.el('cf-factor-' + i).setAttribute('fill', v === 0 ? GOOD : PAL.main);
      });
      ctx.el('cf-product').textContent = vals.map(signed).join(' · ') + ' = ' + signed(product);
      rootHandle.setAttribute('transform', 'translate(' + (49 + (value + 4) * 38) + ' 265)');
      rootHandle.setAttribute('aria-valuenow', String(value));
      rootHandle.setAttribute('aria-valuetext', 'איקס ' + value + '; ערכי הגורמים ' + vals.join(', ') + '; מכפלה ' + product + '; נשמרו ' + Object.keys(found).length + ' פתרונות');
      roots.forEach(function (root, i) {
        ctx.el('cf-root-dot-' + i).setAttribute('fill', found[root] ? GOOD : '#fff');
        ctx.el('cf-root-badge-' + i).textContent = found[root] ? 'x = ' + signed(root) : '…';
      });
      status.querySelector('#cf-roots-status').textContent = 'נשמרו ' + Object.keys(found).length + ' מתוך שלושה פתרונות. הצבה נוכחית: איקס ' + value + '.';
      ctx.caption(m('x = ' + signed(value) + ' → 2x³ − 8x = ' + signed(product)));
    }
    function setValue(v) { if (!done) { value = clamp(v, -4, 4); render(); } }
    function check() {
      if (done) return;
      if (roots.indexOf(value) === -1) {
        ctx.sfx('error'); ctx.note('בהצבה זו אף גורם אינו אפס, ולכן גם המכפלה אינה אפס. מצאו מתי ' + m('2x = 0') + ', ' + m('x − 2 = 0') + ' או ' + m('x + 2 = 0') + '.');
        return;
      }
      found[value] = true; render();
      if (Object.keys(found).length === 3) {
        done = true;
        rootHandle.setAttribute('aria-disabled', 'true');
        solved(ctx, 'אספתם ' + m('x ∈ {−2, 0, 2}') + '. פירוק מלא מוכיח שאין פתרונות נוספים: במכפלת מספרים ממשיים השווה לאפס, לפחות גורם אחד חייב להיות אפס. אסור לחלק מראש ב־' + m('x') + ', כי אז נאבד את אפס.');
      } else ctx.note('נשמר ' + m('x = ' + signed(value)) + '. חפשו גם את ערכי האפס של הגורמים האחרים; אין צורך שכל הגורמים יתאפסו יחד.', 'good');
    }
    control(ctx, 'cf-x-less', 'הקטינו את x באחת', function () { setValue(value - 1); }, true);
    control(ctx, 'cf-x-more', 'הגדילו את x באחת', function () { setValue(value + 1); });
    control(ctx, 'cf-root-check', 'בדקו ושמרו פתרון', check);
    sliderKeys(rootHandle, function () { return value; }, setValue, check, -4, 4);
    ctx.drag(rootHandle, { move: function (x) { setValue((x - 49) / 38 - 4); }, end: check });
    render(); ctx.note('גררו על הציר ושחררו לבדיקה, או שנו בכפתורים ולחצו בדיקה. במקלדת: Tab לידית, חיצים להזזה ו־Enter או Space לשמירה. יש לאסוף שלושה פתרונות שונים.');
  }

  // Two movable factor tiles match the numerator factors to identical denominator factors.
  function fractionWorkshop(ctx) {
    var domain = [false, false, false], domainOK = false, factored = false;
    ctx.svg.setAttribute('role', 'group');
    var positions = [0, 0], cancelled = [false, false], done = false;
    var names = ['x − 2', 'x + 2'], anchors = [154, 302];
    ctx.draw(focusStyle() + hebText(201, 25, 'תחום → פירוק מלא → התאמת גורמים')
      + '<g id="cf-original">' + mathText(201, 91, '2x³ − 8x', 27)
      + '<line x1="63" y1="112" x2="339" y2="112" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + mathText(201, 153, 'x² − 4', 27) + '</g>'
      + '<g id="cf-factored" display="none">' + mathText(48, 88, '2x ·', 22)
      + '<line x1="23" y1="126" x2="379" y2="126" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + names.map(function (name, i) {
        return box(anchors[i] - 62, 150, 124, 54) + mathText(anchors[i], 183, name, 22)
          + '<line id="cf-den-strike-' + i + '" x1="' + (anchors[i] - 54) + '" y1="177" x2="' + (anchors[i] + 54) + '" y2="177" stroke="' + GOOD + '" stroke-width="4" display="none"/>'
          + '<g class="cf-handle" id="cf-cancel-handle-' + i + '" tabindex="0" role="slider" aria-label="התאמת הגורם ' + name
          + ' למקבילו במכנה; חץ מטה מתאים, Enter או Space מצמצמים" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" aria-valuetext="טרם פורק" aria-disabled="true" style="cursor:grab">'
          + '<circle r="40" fill="transparent"/><rect class="cf-dot" x="-62" y="-28" width="124" height="56" rx="12" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
          + mathText(0, 8, name, 22) + '<line id="cf-num-strike-' + i + '" x1="-54" y1="0" x2="54" y2="0" stroke="' + GOOD + '" stroke-width="4" display="none"/></g>';
      }).join('') + '</g>'
      + hebText(201, 239, 'הביטוי לאחר הפעולות שבוצעו')
      + mathText(201, 273, '2x³ − 8x', 22, PAL.main, 'cf-result-top')
      + '<line x1="48" y1="286" x2="354" y2="286" stroke="' + PAL.ink + '" stroke-width="2.5"/>'
      + mathText(201, 314, 'x² − 4', 22, PAL.main, 'cf-result-bottom')
      + hebText(201, 348, 'התחום עדיין דורש בדיקה', 14, PAL.ink, 'cf-domain-label'));
    var buttons = [], matchButtons = [];
    var status = ctx.extra('<div id="cf-fraction-status" class="sceneStrip" role="status" aria-live="polite" style="padding:10px"></div>');
    function render() {
      buttons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(domain[i])); b.disabled = domainOK; });
      domainButton.disabled = domainOK;
      factorButton.disabled = !domainOK || factored;
      ctx.el('cf-original').setAttribute('display', factored ? 'none' : 'inline');
      ctx.el('cf-factored').setAttribute('display', factored ? 'inline' : 'none');
      names.forEach(function (name, i) {
        var h = ctx.el('cf-cancel-handle-' + i);
        h.setAttribute('transform', 'translate(' + anchors[i] + ' ' + (80 + positions[i] * 97) + ')');
        h.setAttribute('aria-valuenow', String(positions[i]));
        h.setAttribute('aria-valuetext', cancelled[i] ? 'הגורם ' + name + ' צומצם; האיסור נשמר' : positions[i] ? 'הגורם ' + name + ' מול הגורם הזהה במכנה; Enter או Space לצמצום' : 'הגורם ' + name + ' במונה; חץ מטה להתאמה');
        h.setAttribute('aria-disabled', String(!factored || cancelled[i]));
        h.setAttribute('opacity', cancelled[i] ? '0.55' : '1');
        ctx.el('cf-num-strike-' + i).setAttribute('display', cancelled[i] ? 'inline' : 'none');
        ctx.el('cf-den-strike-' + i).setAttribute('display', cancelled[i] ? 'inline' : 'none');
        matchButtons[i].disabled = !factored || cancelled[i];
        matchButtons[i].setAttribute('aria-pressed', String(cancelled[i]));
      });
      var remain = names.filter(function (_, i) { return !cancelled[i]; }).map(function (name) { return '(' + name + ')'; }).join('');
      ctx.el('cf-result-top').textContent = factored ? '2x' + remain : '2x³ − 8x';
      ctx.el('cf-result-bottom').textContent = factored ? remain || '1' : 'x² − 4';
      ctx.el('cf-domain-label').textContent = domainOK ? 'האיסורים נשמרים: איקס אינו מינוס שתיים ואינו שתיים' : 'סמנו רק את ערכי האפס של המכנה המקורי';
      ctx.el('cf-domain-label').setAttribute('fill', domainOK ? GOOD : PAL.ink);
      status.querySelector('#cf-fraction-status').textContent = 'תחום ' + (domainOK ? 'אושר' : 'טרם אושר') + '; פירוק ' + (factored ? 'בוצע' : 'טרם בוצע') + '; צומצמו ' + cancelled.filter(Boolean).length + ' משני הגורמים.';
      ctx.caption(domainOK ? m('x ≠ −2, x ≠ 2') : m('x² − 4 ≠ 0'));
    }
    [-2, 2, 0].forEach(function (value, i) {
      buttons.push(control(ctx, 'cf-domain-' + i, 'סמנו כאסור: x = ' + signed(value), function () {
        if (domainOK) return;
        domain[i] = !domain[i]; render();
        if (i === 2 && domain[i]) ctx.note('אפס מאפס את המונה, אבל המכנה הוא ' + m('−4') + '. הוא ערך מותר, ולכן אין לסמנו כאסור.');
      }, true));
    });
    var domainButton = control(ctx, 'cf-domain-confirm', 'אשרו את תחום ההגדרה', function () {
      if (domainOK) return;
      if (!(domain[0] && domain[1] && !domain[2])) {
        ctx.sfx('error'); ctx.note('המכנה הוא ' + m('x² − 4 = (x − 2)(x + 2)') + '. בדיוק ' + m('−2') + ' ו־' + m('2') + ' אסורים; אפס במונה מותר כשהמכנה אינו אפס.'); return;
      }
      domainOK = true; render();
      ctx.note('התחום אושר לפני צמצום. כעת פרקו גם את המונה: גורם משותף ואחריו הפרש ריבועים.', 'good');
    });
    var factorButton = control(ctx, 'cf-fraction-factor', 'פרקו מונה ומכנה במלואם', function () {
      if (!domainOK || factored) return;
      factored = true; render();
      ctx.note('המונה: ' + m('2x(x² − 4) = 2x(x − 2)(x + 2)') + '. המכנה: ' + m('(x − 2)(x + 2)') + '. גררו כל גורם אל התאום שמתחתיו; אפשר גם בכפתורים או בחץ מטה ואז Enter או Space.');
    });
    function setPosition(i, v) { if (factored && !cancelled[i]) { positions[i] = clamp(v, 0, 1); render(); } }
    function cancel(i) {
      if (!factored || cancelled[i] || done) return;
      if (positions[i] !== 1) { ctx.note('התאימו את הגורם למקבילו במכנה: גרירה מטה, חץ מטה או כפתור ההתאמה.'); return; }
      cancelled[i] = true; render();
      if (cancelled.every(Boolean)) {
        done = true;
        ctx.caption(m('2x') + ' בתחום המקורי: ' + m('x ≠ −2, x ≠ 2'));
        solved(ctx, 'שני הגורמים צומצמו, כי שניהם שונים מאפס בתחום המקורי. נשאר ' + m('2x') + ', אבל ' + m('x = ±2') + ' עדיין אסור. למשל באפס מתקבלת מנה של אפס ומינוס ארבע, כלומר אפס: ' + m('2 · 0 = 0') + '.');
      } else ctx.note('צומצם הגורם ' + m('(' + names[i] + ')') + ' השלם. התאימו גם את הגורם האחר; שני האיסורים נשארים.', 'good');
    }
    names.forEach(function (name, i) {
      matchButtons.push(control(ctx, 'cf-match-' + i, 'התאימו וצמצמו את הגורם ' + name, function () { setPosition(i, 1); cancel(i); }));
      var tile = ctx.el('cf-cancel-handle-' + i);
      sliderKeys(tile, function () { return positions[i]; }, function (v) { setPosition(i, v); }, function () { cancel(i); }, 0, 1);
      ctx.drag(tile, { move: function (x, y) { setPosition(i, (y - 80) / 97); }, end: function () { cancel(i); } });
    });
    render(); ctx.note('קודם סמנו את כל הערכים האסורים ואשרו, ואז פרקו. לאחר הפירוק: גרירה למכנה, כפתורי התאמה, או Tab לידית וחיצים עם Enter או Space. אי אפשר לצמצם לפני פירוק ותחום נכון.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'פירוק מלא — משוואות ושברים עם אליהו',
      sub: 'לא עוצרים אחרי גורם משותף: ממשיכים עד למכפלה שמאפשרת לפתור ולצמצם.',
      tip: 'שלום, אני אליהו. היום נשמור על כל גורם: תחילה פירוק מלא, אחר כך שימוש במכפלה אפס או צמצום בתחום המותר.',
      eq: m('3x³ − 27x = 3x(x − 3)(x + 3)'),
      note: 'נעבוד במספרים ממשיים. נבנה עץ פירוק, נאסוף את כל הפתרונות ונשמור ערכים אסורים גם כשהגורמים שלהם נעלמים.',
      cue: 'מתחילים מסדרת פירוק', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'עץ פירוק — שני מהלכים נחוצים',
      sub: 'הוציאו גורם משותף ואז פרקו את הסוגריים. בגרירה, בכפתורים או בחיצים; Enter או Space בודקים.',
      tip: 'הגורם המשותף הגדול ביותר הוא גם מספרי וגם אלגברי. בסוגריים יישאר הפרש ריבועים שעוד צריך לפרק.',
      aspect: [W, 456], alt: 'עץ של שלושה איקס בשלישית פחות עשרים ושבעה איקס. ידית אחת בוחרת גורם משותף וידית שנייה משנה את המספר בזוג גורמי הפרש הריבועים. כל מנה ביניים מוצגת במדויק.',
      cue: 'בנו פירוק מלא בשני שלבים', cueDone: 'כל הגורמים האלגבריים ליניאריים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cf-tree-check', text: 'ראשית הוציאו שלושה איקס. אחר כך מצאו מספר שריבועו תשע.' }, setup: factorTree
    },
    {
      mode: 'quiz', tA: 'פירוק מלא ולא רק ביטוי שקול', sub: 'איזו אפשרות היא הפירוק המלא של ' + m('4x³ − 36x') + '?',
      tip: 'אחרי הוצאת הגורם המשותף, בדקו אם הסוגריים עדיין מתפרקים לפי נוסחה.', btn: 'המשך ←',
      win: 'נכון. גורם משותף ואחריו הפרש ריבועים נותנים פירוק מלא.', wrongSay: 'פירוק שקול יכול להיות לא מלא. בדקו גם מה נשאר בתוך הסוגריים.',
      opts: [
        { t: m('4x(x² − 9)'), f: 'זה שקול למקור, אבל לא מלא: ' + m('x² − 9 = (x − 3)(x + 3)') + ' עדיין מתפרק.' },
        { t: m('4x(x − 3)(x + 3)'), c: true, f: 'נכון: ' + m('4x(x² − 9) = 4x(x − 3)(x + 3)') + '. פתיחה מחזירה ' + m('4x³ − 36x') + '.' },
        { t: m('4x(x − 3)²'), f: 'ריבוע הפרש אינו הפרש ריבועים. הפתיחה נותנת ' + m('4x³ − 24x² + 36x') + ', לא את המקור.' },
        { t: m('4(x − 3)(x + 3)'), f: 'אבד הגורם ' + m('x') + '. הפתיחה נותנת ' + m('4x² − 36') + ', ולא ' + m('4x³ − 36x') + '.' }
      ],
      hints: ['הגורם המשותף הגדול ביותר הוא ' + m('4x') + '.', 'בסוגריים יישאר ' + m('x² − 9') + '; זהו הפרש של שני ריבועים.']
    },
    {
      mode: 'scene', tA: 'מכפלה אפס — לא מאבדים פתרון',
      sub: 'הציבו בציר ואספו את כל הפתרונות. גרירה ושחרור בודקים; בכפתורים או בחיצים, ואז Enter או Space.',
      tip: 'מכפלה של מספרים ממשיים שווה לאפס אם ורק אם לפחות אחד הגורמים שווה לאפס. אין צורך שכל הגורמים יתאפסו יחד.',
      aspect: [W, 374], alt: 'הפירוק שני איקס כפול איקס פחות שתיים כפול איקס ועוד שתיים. ידית על ציר משלילי ארבע עד ארבע מעדכנת את שלושת הגורמים ואת המכפלה; שלושה תאים שומרים פתרונות שונים.',
      cue: 'אספו שלושה פתרונות, כולל אפס', cueDone: 'כל ערכי האפס של הגורמים נאספו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cf-root-check', text: 'בדקו מתי כל אחד משלושת הגורמים מתאפס; אל תחלקו באיקס.' }, setup: zeroProduct
    },
    {
      mode: 'quiz', tA: 'כל פתרונות המשוואה', sub: 'פתרו במספרים ממשיים: ' + m('3x³ − 12x = 0') + '.',
      tip: 'פרקו ל־' + m('3x(x − 2)(x + 2) = 0') + '. כל גורם ליניארי נותן אפשרות לאפס.', btn: 'המשך ←',
      win: 'נכון. אפס הוא פתרון נוסף על שני הפתרונות של הפרש הריבועים.', wrongSay: 'אל תחלקו באיקס לפני שבדקתם את אפס. כל גורם יכול לאפס את המכפלה.',
      opts: [
        { t: m('x ∈ {−2, 2}'), f: 'שני אלה פתרונות, אבל חסר ' + m('x = 0') + ', שמאפס את הגורם ' + m('3x') + '.' },
        { t: m('x ∈ {−4, 0, 4}'), f: 'פתרונות ' + m('x² = 4') + ' הם מינוס שתיים ושתיים, לא מינוס ארבע וארבע. בהצבת ארבע המקור הוא ' + m('192 − 48 = 144') + ', לא אפס.' },
        { t: m('x ∈ {−2, 0, 2}'), c: true, f: 'נכון: ' + m('3x = 0') + ' או ' + m('x − 2 = 0') + ' או ' + m('x + 2 = 0') + '. מכאן בדיוק שלושת הפתרונות הללו.' },
        { t: m('x = 2') + ' בלבד', f: 'שתיים הוא פתרון, אך גם מינוס שתיים מאפס את ' + m('x + 2') + ' ואפס מאפס את ' + m('3x') + '.' }
      ],
      hints: ['הוציאו ' + m('3x') + ' ופרקו את ' + m('x² − 4') + '.', 'כתבו שלוש משוואות קטנות, אחת לכל גורם. התנאי הוא לפחות גורם אחד אפס, לא כולם.']
    },
    {
      mode: 'scene', tA: 'שבר — פירוק מלא לפני התאמה',
      sub: 'אשרו תחום, פרקו, ואז התאימו שני גורמים. גרירה, כפתורים או חיצים עם Enter או Space.',
      tip: 'למונה דרושים שני מהלכי פירוק. צמצום מותר רק בגורמים שלמים שאינם אפס, וכל האיסורים של המכנה המקורי נשמרים.',
      aspect: [W, 366], alt: 'שבר עם שני איקס בשלישית פחות שמונה איקס במונה ואיקס בריבוע פחות ארבע במכנה. לאחר אישור תחום ופירוק, שני גורמים נגררים אנכית אל גורמים זהים במכנה. התוצאה החלקית והתחום מתעדכנים.',
      cue: 'צמצמו שני גורמים ושמרו את שני האיסורים', cueDone: 'נשאר שני איקס בתחום המקורי. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'cf-domain-confirm', text: 'התחום נקבע לפי איקס בריבוע פחות ארבע. אפס במונה אינו ערך אסור.' }, setup: fractionWorkshop
    },
    {
      mode: 'quiz', tA: 'מה נשאר לאחר פירוק וצמצום?',
      sub: 'המונה הוא ' + m('6x³ − 54x') + ' והמכנה הוא ' + m('3x² − 27') + '. בחרו ביטוי מצומצם עם התחום המקורי.',
      tip: 'פרקו את המונה ואת המכנה במלואם. שמרו את כל ערכי האפס של המכנה המקורי גם אחרי הצמצום.', btn: 'המשך ←',
      win: 'נכון. נשאר שני איקס, אבל מינוס שלוש ושלוש עדיין אסורים.', wrongSay: 'בדקו גם את הגורם שנשאר במונה וגם את האיסורים במכנה לפני צמצום.',
      opts: [
        { t: m('2x') + ', כאשר ' + m('x ≠ −3, x ≠ 3'), c: true, f: 'המונה הוא ' + m('6x(x − 3)(x + 3)') + ' והמכנה ' + m('3(x − 3)(x + 3)') + '. צמצום משאיר ' + m('2x') + ', ושני האיסורים נשמרים.' },
        { t: m('2x') + ' לכל מספר ממשי', f: 'הביטוי המצומצם נכון, אך המקור אינו מוגדר ב־' + m('x = ±3') + '. הצמצום אינו מתיר ערכים אלה.' },
        { t: m('2x') + ', כאשר ' + m('x ≠ 0') + ' בלבד', f: 'אפס מותר: המכנה בו הוא ' + m('−27') + ', לא אפס. האיסורים הנכונים הם ' + m('x = −3') + ' ו־' + m('x = 3') + '.' },
        { t: m('2') + ', כאשר ' + m('x ≠ −3, x ≠ 3'), f: 'אבד גורם ' + m('x') + ' מהמונה. למשל בהצבת שתיים מתקבלים מונה ' + m('−60') + ' ומכנה ' + m('−15') + ', ולכן התוצאה ארבע ולא שתיים.' }
      ],
      hints: ['הוציאו במונה ' + m('6x') + ' ובמכנה ' + m('3') + '.', 'בשניהם נשאר ' + m('x² − 9') + '. לאחר פירוק וצמצום נשאר היחס בין ' + m('6x') + ' ל־' + m('3') + ', אך שני שורשי המכנה אסורים.']
    },
    {
      mode: 'quiz', tA: 'אפס במונה — או איסור במכנה?',
      sub: 'שבר שמונהו ' + m('x³ − 25x') + ' ומכנהו ' + m('x² − 25') + ' שווה לאפס. מהי קבוצת הפתרונות במקור?',
      tip: 'פרקו במונה ' + m('x(x − 5)(x + 5)') + ', ואז סננו את ערכי האפס שהמכנה אוסר.', btn: 'לסיכום ←',
      win: 'נכון. רק אפס הוא פתרון מותר; מינוס חמש וחמש אינם בתחום.', wrongSay: 'כדי ששבר יהיה אפס צריך מונה אפס וגם מכנה שאינו אפס. פתרון שמאפס את המכנה אינו מותר.',
      opts: [
        { t: m('x ∈ {−5, 0, 5}'), f: 'אלה ערכי האפס של המונה, אבל ' + m('x = ±5') + ' מאפסים גם את המכנה ולכן חייבים להיפסל.' },
        { t: m('x ∈ {−5, 5}'), f: 'בחרתם בדיוק את הערכים האסורים: בכל אחד המכנה ' + m('x² − 25') + ' הוא אפס. לא מתקבל שבר מוגדר.' },
        { t: 'אין פתרון', f: 'יש פתרון מותר: ב־' + m('x = 0') + ' המונה אפס והמכנה ' + m('−25') + ', לכן השבר שווה לאפס.' },
        { t: m('x = 0') + ' בלבד', c: true, f: 'נכון. הצמצום נותן ' + m('x') + ' בתחום ' + m('x ≠ −5, x ≠ 5') + '. במשוואה ' + m('x = 0') + ', אפס מותר ואף נבדק במקור: מונה אפס, מכנה מינוס עשרים וחמש.' }
      ],
      hints: ['תחילה אסרו את שני ערכי האפס של המכנה ' + m('x² − 25') + '.', 'אחרי פירוק וצמצום נשאר ' + m('x') + '. איזה ערך מאפס אותו ואינו בין האיסורים?']
    },
    {
      mode: 'finish', tA: 'פירוק מלא — כל גורם חשוב', sub: 'השלמתם מסלול: גורם משותף, נוסחה, כל פתרונות המכפלה וסינון לפי תחום.',
      tip: 'כל הכבוד. אל תעצרו בסוגריים שעדיין מתפרקים, אל תחלקו בגורם שיכול להיות אפס, ואל תשכחו את המכנה המקורי.',
      cue: 'אפשר לחזור ולבנות שוב', btn: 'שחקו שוב ↻', finalLead: 'במספרים ממשיים: מפרקים עד הסוף; במשוואה אוספים כל ערך אפס; בשבר שומרים את תחום המקור.',
      formula: m('3x³ − 27x = 3x(x − 3)(x + 3)') + ' · ' + m('abc = 0 ⇔ a = 0 ∨ b = 0 ∨ c = 0') + ' · מכנה מקורי שונה מאפס'
    }
  ];
  window.NoamGame.boot({
    slug: 'complete-factorization-equations-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'השלמת סדרת פירוק', math: '4x(x − 3)(x + 3)' },
      { step: 4, name: 'כל פתרונות מכפלה אפס', math: 'x ∈ {−2, 0, 2}' },
      { step: 6, name: 'צמצום אחרי פירוק מלא ושמירת התחום', math: '2x, x ≠ ±3' },
      { step: 7, name: 'סינון פתרונות לפי המכנה המקורי', math: 'x = 0, x ≠ ±5' }
    ]
  });
}());
