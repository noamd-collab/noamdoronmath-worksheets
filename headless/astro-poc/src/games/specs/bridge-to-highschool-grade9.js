/** גשר לחטיבה העליונה: תחום, שתי דרכי פתרון וחיתוך שאינו תמיד פתרון.
 * Topic 20; landing: /transition-to-high-school-grade-9.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var W = 402, GOOD = '#166534', BAD = '#b91c1c', FOCUS = '#b45309';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v))); }
  function n(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function signed(v) { return v < 0 ? ' − ' + Math.abs(v) : ' + ' + v; }
  function tx(x, y, value, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="'
      + (size || 18) + '" fill="' + (color || P.ink) + '">' + value + '</text>';
  }
  function he(x, y, value, size, color) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo,sans-serif" font-weight="700" font-size="'
      + (size || 14) + '" fill="' + (color || P.ink) + '">' + value + '</text>';
  }
  function svgFraction(x, y, top, bottom) {
    return tx(x, y - 12, top, 21, P.main)
      + '<line x1="' + (x - 55) + '" y1="' + y + '" x2="' + (x + 55) + '" y2="' + y + '" stroke="' + P.main + '" stroke-width="2.5"/>'
      + tx(x, y + 26, bottom, 21, P.main);
  }
  function fraction(top, bottom) {
    return '<span dir="ltr" style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.3">'
      + '<span style="padding:0 5px;border-bottom:2px solid currentColor">' + m(top) + '</span><span>' + m(bottom) + '</span></span>';
  }
  function controlStyle() {
    return '<style>#sceneExtra .bridgeControls{display:flex;flex-direction:column;gap:10px;padding:12px 8px;align-items:center}'
      + '#sceneExtra .bridgeRow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;max-width:100%}'
      + '#sceneExtra button{min-width:44px;min-height:44px;padding:9px 12px;white-space:normal;max-width:100%}'
      + '#sceneExtra button:focus-visible{outline:3px solid ' + FOCUS + ';outline-offset:3px}'
      + '#sceneExtra [data-verified="true"]{border:2px solid ' + GOOD + ';background:#f0fdf4}'
      + '.bridgeHandle:focus-visible{outline:none}.bridgeHandle:focus-visible .bridgeDot{stroke:' + FOCUS + ';stroke-width:6}'
      + '.bridgeRead{font:700 17px Secular One,sans-serif}.bridgeHelp{font-size:13px;line-height:1.7;text-align:center}</style>';
  }
  function handleMarkup(id, label, lo, hi) {
    return '<g id="' + id + '" class="bridgeHandle" tabindex="0" role="slider" aria-label="' + label
      + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + lo + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="bridgeDot" r="10" fill="' + P.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  /** All routes call the same setter and check; no scene redraw while dragging. */
  function attachSlider(ctx, id, cfg) {
    if (ctx.svg) ctx.svg.setAttribute('role', 'group');
    var node = ctx.el(id);
    node.addEventListener('keydown', function (ev) {
      var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
      if (d) { ev.preventDefault(); cfg.set(cfg.get() + d); }
      else if (ev.key === 'Home') { ev.preventDefault(); cfg.set(cfg.lo); }
      else if (ev.key === 'End') { ev.preventDefault(); cfg.set(cfg.hi); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cfg.check(); }
    });
    ctx.drag(node, {
      move: function (x, y) { cfg.set(cfg.project(x, y)); },
      end: function () { cfg.check(); }
    });
    ctx.register(id, node);
    return node;
  }
  function setSlider(node, value, x, y, description) {
    node.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    node.setAttribute('aria-valuenow', String(value));
    node.setAttribute('aria-valuetext', description);
  }
  function bind(box, id, fn) { box.querySelector('#' + id).addEventListener('click', fn); }
  function winScene(ctx, message) { ctx.sfx('correct'); ctx.note(message, 'good'); ctx.solved(); }

  function domainLab(ctx) {
    var x = 0, sawHole = false, solved = false;
    var box = ctx.extra(controlStyle() + '<div class="bridgeControls">'
      + '<div class="bridgeRead" id="domainRead" dir="ltr" role="status" aria-live="polite"></div>'
      + '<div class="bridgeRow" dir="ltr"><button type="button" id="domainMinus" aria-label="הקטן את הקלט באחת">←</button>'
      + '<bdi class="bridgeRead">x</bdi><button type="button" id="domainPlus" aria-label="הגדל את הקלט באחת">→</button></div>'
      + '<button type="button" id="domainCheck">בדוק את הקלט</button>'
      + '<div class="bridgeHelp">גרור את הסמן או השתמש בכפתורים. כשהסמן ממוקד: חיצים משנים קלט; Enter או Space בודקים. בדוק תחילה 2 ואחר כך 3.</div></div>');
    var art = he(201, 24, 'המכנה המקורי הוא שומר הסף', 15, P.dark)
      + tx(74, 84, 'g(x) =', 20) + svgFraction(180, 76, 'x² − 4', 'x − 2')
      + tx(309, 84, 'x ≠ 2', 19, BAD)
      + '<rect x="30" y="124" width="342" height="85" rx="13" fill="#fff" stroke="' + P.line + '"/>'
      + tx(201, 153, 'x² − 4 = (x − 2)(x + 2)', 18)
      + '<text id="domainEval" x="201" y="185" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="19" fill="' + P.main + '"></text>'
      + '<line x1="54" y1="266" x2="348" y2="266" stroke="' + P.line + '" stroke-width="5"/>';
    for (var t = -2; t <= 4; t++) {
      var px = 54 + (t + 2) * 49;
      art += '<line x1="' + px + '" y1="257" x2="' + px + '" y2="275" stroke="' + P.ink + '" stroke-width="2"/>' + tx(px, 299, n(t), 14);
    }
    art += '<circle cx="250" cy="266" r="8" fill="#fff" stroke="' + BAD + '" stroke-width="3"/>'
      + he(201, 229, 'בציר בוחנים קלטים, לא מגבילים את התחום', 12)
      + handleMarkup('domainHandle', 'קלט לבדיקה; חיצים משנים, Enter או Space בודקים', -2, 4);
    ctx.draw(art);
    var handle = attachSlider(ctx, 'domainHandle', {
      lo: -2, hi: 4, get: function () { return x; }, set: change, check: check,
      project: function (sx) { return (sx - 54) / 49 - 2; }
    });
    function render() {
      var top = x * x - 4, bottom = x - 2;
      var desc = 'קלט ' + n(x) + '; מונה ' + n(top) + '; מכנה ' + n(bottom)
        + (bottom === 0 ? '; הביטוי אינו מוגדר' : '; פלט ' + n(x + 2));
      setSlider(handle, x, 54 + (x + 2) * 49, 266, desc);
      box.querySelector('#domainRead').textContent = 'x = ' + n(x) + ' · ' + (bottom === 0 ? '0 ÷ 0' : 'g(x) = ' + n(x + 2));
      ctx.el('domainEval').textContent = n(top) + ' ÷ ' + n(bottom) + (bottom === 0 ? '' : ' = ' + n(x + 2));
      ctx.caption('לאחר צמצום: ' + m('g(x) = x + 2') + ', אבל רק עבור ' + m('x ≠ 2') + '.');
      if (bottom === 0) ctx.note('המונה והמכנה שניהם אפס, אבל אפס חלקי אפס אינו מוגדר. גם אחרי צמצום אסור להציב 2. לחץ בדיקה כדי לתעד את הקלט האסור.');
      else ctx.note('המכנה אינו אפס, ולכן הקלט מותר. מונה ' + m(n(top)) + ' ומכנה ' + m(n(bottom)) + ' נותנים פלט ' + m(n(x + 2)) + '. בדוק גם 2 וגם 3.');
    }
    function change(v) { x = clamp(v, -2, 4); render(); }
    function check() {
      if (solved) return;
      if (x === 2) {
        sawHole = true;
        ctx.note('תיעדת קלט אסור: ' + m('x = 2') + '. צמצום אינו ממלא את החור. כעת עבור ל־' + m('x = 3') + ' ובדוק את הפלט.', 'good');
      } else if (x === 3 && sawHole) {
        solved = true;
        winScene(ctx, 'השווית מקור וצמצום: ב־' + m('x = 3') + ' מתקבל ' + m('5 ÷ 1 = 5') + ', וב־' + m('x = 2') + ' המקור אינו מוגדר.');
      } else if (!sawHole) ctx.note('לפני האישור צריך לבדוק את הקלט 2 ולהבחין שהוא אינו מוגדר. אחר כך בדוק 3.');
      else ctx.note('הקלט הזה מותר, אבל הבדיקה המבוקשת היא 3: שם המונה 5 והמכנה 1.');
    }
    bind(box, 'domainMinus', function () { change(x - 1); });
    bind(box, 'domainPlus', function () { change(x + 1); });
    bind(box, 'domainCheck', check);
    render();
  }

  function twoMethodsLab(ctx) {
    var p = 0, h = 0, factorOK = false, squareOK = false, solved = false;
    var box = ctx.extra(controlStyle() + '<div class="bridgeControls">'
      + '<div class="bridgeHelp">אותה משוואה, שתי דרכים. גרור ידית בכל מסלול או כוון בכפתורים. חיצים משנים את הידית הממוקדת; Enter או Space בודקים את המסלול.</div>'
      + '<div class="bridgeRow" dir="ltr"><button type="button" id="factorMinus" aria-label="הקטן את p באחת">−</button>'
      + '<bdi id="factorRead" class="bridgeRead" role="status" aria-live="polite"></bdi>'
      + '<button type="button" id="factorPlus" aria-label="הגדל את p באחת">+</button></div>'
      + '<button type="button" id="factorCheck" data-verified="false" aria-pressed="false">בדוק מסלול פירוק</button>'
      + '<div class="bridgeRow" dir="ltr"><button type="button" id="squareMinus" aria-label="הקטן את h באחת">−</button>'
      + '<bdi id="squareRead" class="bridgeRead" role="status" aria-live="polite"></bdi>'
      + '<button type="button" id="squarePlus" aria-label="הגדל את h באחת">+</button></div>'
      + '<button type="button" id="squareCheck" data-verified="false" aria-pressed="false">בדוק מסלול השלמת ריבוע</button></div>');
    ctx.draw(tx(201, 27, 'x² − 2x − 3 = 0', 24, P.dark)
      + '<rect x="24" y="47" width="354" height="172" rx="14" fill="#fff" stroke="' + P.line + '"/>'
      + he(201, 72, 'פירוק: סכום קבוע, מכפלה מתכווננת', 14)
      + tx(201, 101, 'p + q = −2;  pq = −3', 18)
      + '<text id="factorExpansion" x="201" y="129" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="17"></text>'
      + '<line x1="69" y1="172" x2="333" y2="172" stroke="' + P.line + '" stroke-width="5"/>'
      + tx(69, 200, '−3', 13) + tx(333, 200, '3', 13)
      + '<rect x="24" y="233" width="354" height="170" rx="14" fill="#fff" stroke="' + P.line + '"/>'
      + he(201, 257, 'השלמת ריבוע: התאמת המקדם של x', 14)
      + tx(201, 284, '(x − h)² = h² + 3', 19)
      + '<text id="squareExpansion" x="201" y="311" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="18"></text>'
      + '<line x1="69" y1="356" x2="333" y2="356" stroke="' + P.line + '" stroke-width="5"/>'
      + tx(69, 386, '0', 13) + tx(333, 386, '3', 13)
      + handleMarkup('factorHandle', 'מקדם p בפירוק; q נקבע כך שסכומם מינוס שתיים', -3, 3)
      + handleMarkup('squareHandle', 'מרכז h להשלמת ריבוע; התאמת המקדם מינוס שתיים', 0, 3));
    var factorHandle = attachSlider(ctx, 'factorHandle', {
      lo: -3, hi: 3, get: function () { return p; }, set: setP, check: checkFactor,
      project: function (sx) { return (sx - 69) / 44 - 3; }
    });
    var squareHandle = attachSlider(ctx, 'squareHandle', {
      lo: 0, hi: 3, get: function () { return h; }, set: setH, check: checkSquare,
      project: function (sx) { return (sx - 69) / 88; }
    });
    function render() {
      var q = -2 - p;
      ctx.el('factorExpansion').textContent = '(x' + signed(p) + ')(x' + signed(q) + ') = x² − 2x' + signed(p * q);
      ctx.el('squareExpansion').textContent = 'x²' + signed(-2 * h) + 'x − 3 = 0';
      setSlider(factorHandle, p, 69 + (p + 3) * 44, 172, 'p ' + n(p) + '; q ' + n(q) + '; מכפלה ' + n(p * q));
      setSlider(squareHandle, h, 69 + h * 88, 356, 'h ' + h + '; מקדם של x ' + n(-2 * h) + '; אגף ימין ' + (h * h + 3));
      box.querySelector('#factorRead').textContent = 'p = ' + n(p) + ' · q = ' + n(q);
      box.querySelector('#squareRead').textContent = 'h = ' + h + ' · h² + 3 = ' + (h * h + 3);
      box.querySelector('#factorCheck').setAttribute('data-verified', String(factorOK));
      box.querySelector('#factorCheck').setAttribute('aria-pressed', String(factorOK));
      box.querySelector('#squareCheck').setAttribute('data-verified', String(squareOK));
      box.querySelector('#squareCheck').setAttribute('aria-pressed', String(squareOK));
      ctx.caption('המטרה בשני המסלולים היא אותה משוואה: ' + m('x² − 2x − 3 = 0') + '.');
    }
    function setP(v) {
      if (solved) return;
      p = clamp(v, -3, 3); factorOK = false; render();
      ctx.note('הסכום נשמר על מינוס שתיים. התאם את המכפלה למינוס שלוש ואז בדוק פירוק.');
    }
    function setH(v) {
      if (solved) return;
      h = clamp(v, 0, 3); squareOK = false; render();
      ctx.note('בפתיחת הריבוע המקדם של x הוא מינוס פעמיים h. התאם אותו למינוס שתיים ואז בדוק.');
    }
    function finishIfReady() {
      render();
      if (factorOK && squareOK && !solved) {
        solved = true;
        ctx.caption(m('(x − 3)(x + 1) = 0') + ' ↔ ' + m('(x − 1)² = 4'));
        winScene(ctx, 'שתי הדרכים נותנות ' + m('x = −1, 3') + '. בפירוק: גורם שווה אפס; בריבוע: ' + m('x − 1 = ±2') + '. אין להשמיט את השורש השלילי.');
      }
    }
    function checkFactor() {
      if (solved) return;
      if (p * (-2 - p) !== -3) {
        ctx.sfx('error'); ctx.note('הסכום נכון אבל המכפלה היא ' + m(n(p * (-2 - p))) + ', לא מינוס שלוש. חפש 1 ומינוס 3.'); return;
      }
      factorOK = true;
      ctx.note('הפירוק מתאים: ' + m('(x − 3)(x + 1) = 0') + ', ולכן ' + m('x = 3, −1') + '. בדוק גם את מסלול הריבוע.', 'good');
      finishIfReady();
    }
    function checkSquare() {
      if (solved) return;
      if (h !== 1) {
        ctx.sfx('error'); ctx.note('המקדם שבנית הוא ' + m(n(-2 * h)) + ', אך נדרש מינוס שתיים. צריך ' + m('h = 1') + '.'); return;
      }
      squareOK = true;
      ctx.note('השלמת הריבוע מתאימה: ' + m('(x − 1)² = 4') + ', ולכן ' + m('x = 1 ± 2') + '. בדוק גם את מסלול הפירוק.', 'good');
      finishIfReady();
    }
    bind(box, 'factorMinus', function () { setP(p - 1); });
    bind(box, 'factorPlus', function () { setP(p + 1); });
    bind(box, 'squareMinus', function () { setH(h - 1); });
    bind(box, 'squarePlus', function () { setH(h + 1); });
    bind(box, 'factorCheck', checkFactor); bind(box, 'squareCheck', checkSquare);
    render(); ctx.note('בדוק שני מסלולים שקולים. בפירוק התאם את המכפלה; בהשלמת ריבוע התאם את המקדם.');
  }

  function graphLab(ctx) {
    var k = 3, checkedHole = false, solved = false;
    function gx(x) { return 63 + (x + 1) * 55; }
    function gy(y) { return 300 - y * 34; }
    var box = ctx.extra(controlStyle() + '<div class="bridgeControls">'
      + '<div class="bridgeRead" id="graphRead" dir="ltr" role="status" aria-live="polite"></div>'
      + '<div class="bridgeRow" dir="ltr"><button type="button" id="graphMinus" aria-label="הנמך את הישר באחת">−</button>'
      + '<bdi class="bridgeRead">y = k</bdi><button type="button" id="graphPlus" aria-label="הגבה את הישר באחת">+</button></div>'
      + '<button type="button" id="graphCheck">בדוק אם החיתוך הוא פתרון</button>'
      + '<div class="bridgeHelp">גרור את הידית האנכית, השתמש בכפתורים, או בחיצים כשהידית ממוקדת. Enter או Space בודקים. בדוק את הגובה 4, ואז את הגובה 5.</div></div>');
    var art = he(201, 23, 'הגרף הוא ישר, אבל נקודה אחת חסרה', 14, P.dark);
    for (var x = -1; x <= 4; x++) {
      art += '<line x1="' + gx(x) + '" y1="62" x2="' + gx(x) + '" y2="300" stroke="#dbe4ee"/>' + tx(gx(x), 325, n(x), 12);
    }
    for (var y = 0; y <= 7; y++) {
      art += '<line x1="63" y1="' + gy(y) + '" x2="338" y2="' + gy(y) + '" stroke="#dbe4ee"/>' + tx(44, gy(y) + 4, String(y), 12);
    }
    art += '<path d="M57 300 H345 M118 307 V53" stroke="' + P.ink + '" stroke-width="2" fill="none"/>'
      + tx(352, 304, 'x', 14) + tx(118, 46, 'y', 14)
      + '<path d="M' + gx(-1) + ' ' + gy(1) + ' L' + gx(4) + ' ' + gy(6) + '" fill="none" stroke="' + P.main + '" stroke-width="4"/>'
      + tx(202, 47, 'g(x) = x + 2, x ≠ 2', 15, P.main)
      + '<line id="levelLine" x1="63" x2="338" y1="198" y2="198" stroke="' + FOCUS + '" stroke-width="3" stroke-dasharray="8 5"/>'
      + '<circle id="candidateDot" r="7" fill="' + GOOD + '" stroke="#fff" stroke-width="2"/>'
      + '<circle cx="' + gx(2) + '" cy="' + gy(4) + '" r="9" fill="#fff" stroke="' + BAD + '" stroke-width="3"/>'
      + tx(gx(2) + 23, gy(4) - 17, '(2, 4)', 12, BAD)
      + '<line x1="355" y1="96" x2="355" y2="198" stroke="' + P.line + '" stroke-width="4"/>'
      + tx(367, 77, 'k', 14, FOCUS)
      + he(201, 356, 'העיגול הריק אינו נקודה על הגרף', 13, BAD)
      + handleMarkup('graphHandle', 'גובה הישר y שווה k; למעלה או ימינה מגביהים', 3, 6);
    ctx.draw(art);
    var handle = attachSlider(ctx, 'graphHandle', {
      lo: 3, hi: 6, get: function () { return k; }, set: change, check: check,
      project: function (sx, sy) { return (300 - sy) / 34; }
    });
    function render() {
      var candidate = k - 2;
      ctx.el('levelLine').setAttribute('y1', gy(k)); ctx.el('levelLine').setAttribute('y2', gy(k));
      ctx.el('candidateDot').setAttribute('cx', gx(candidate)); ctx.el('candidateDot').setAttribute('cy', gy(k));
      ctx.el('candidateDot').setAttribute('display', k === 4 ? 'none' : 'inline');
      setSlider(handle, k, 355, gy(k), 'גובה ' + k + '; מועמד x ' + candidate + (k === 4 ? '; המועמד מחוץ לתחום, אין פתרון' : '; נקודת חיתוך חוקית'));
      box.querySelector('#graphRead').textContent = 'y = ' + k + ' · x + 2 = ' + k + ' ⇒ x = ' + candidate;
      ctx.caption('משוואת החיתוך: ' + m('g(x) = ' + k) + '. תמיד בודקים גם את ' + m('x ≠ 2') + '.');
      ctx.note(k === 4 ? 'הישר עובר בחור ' + m('(2, 4)') + '. המועמד 2 אסור, ולכן אין חיתוך עם נקודה ששייכת לגרף. בדוק ותעד.'
        : 'המועמד הוא ' + m('x = ' + candidate) + '. בדיקה במקור, לא מראה הגרף בלבד, קובעת אם הוא פתרון.');
    }
    function change(v) { k = clamp(v, 3, 6); render(); }
    function check() {
      if (solved) return;
      if (k === 4) {
        checkedHole = true;
        ctx.note('תיעדת: ' + m('g(x) = 4') + ' ללא פתרון. ' + m('x = 2') + ' נפסל בגלל המכנה. כעת הגבה ל־5 ובדוק.', 'good');
      } else if (k === 5 && checkedHole) {
        solved = true;
        winScene(ctx, 'בגובה 5 החיתוך הוא ' + m('(3, 5)') + ': ' + m('(3² − 4) ÷ (3 − 2) = 5') + '. בניגוד לגובה 4, זה פתרון בתחום.');
      } else if (!checkedHole) ctx.note('קודם בדוק את גובה 4 כדי לתעד שאין פתרון בחור. אחר כך בדוק את גובה 5.');
      else ctx.note('החיתוך הזה חוקי, אך התבקש להשוות את גובה 4 לגובה 5. עבור ל־5 ובדוק.');
    }
    bind(box, 'graphMinus', function () { change(k - 1); });
    bind(box, 'graphPlus', function () { change(k + 1); });
    bind(box, 'graphCheck', check); render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'גשר לחטיבה העליונה עם אליהו',
      sub: 'לא רק לחשב: לשמור על התחום, להשוות שתי דרכים ולבדוק מה אומר הגרף.',
      tip: 'שלום, אני אליהו. בדרך לתיכון נבדוק לא רק איזו תשובה קיבלנו, אלא גם אם הפעולות והפתרונות באמת מותרים.',
      emoji: '↔', eq: m('g(x) = (x² − 4) ÷ (x − 2), x ≠ 2'),
      note: 'נחקור ביטוי עם קלט אסור, נפתור משוואה בשתי דרכים, ונגלה מדוע חור בגרף אינו פתרון. לכל גרירה יש כפתורים ומקלדת.',
      cue: 'תחום → שתי דרכים → גרף ומשוואה', btn: 'בונים את הגשר ←'
    },
    {
      mode: 'scene', tA: 'צמצום אינו מתקן קלט אסור',
      sub: 'בדוק את 2 ואז את 3 בגרירה, בכפתורים או במקלדת: חיצים משנים, Enter או Space בודקים.',
      tip: 'גם כשהגורם איקס פחות שתיים מצטמצם, תחום ההגדרה נשאר כמו במקור. בדוק את המכנה בפועל.',
      cue: 'בדוק קלט אסור ואז קלט מותר', cueDone: 'הצמצום והתחום נשמרו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 330], alt: 'הביטוי איקס בריבוע פחות ארבע מעל איקס פחות שתיים, ציר קלטים ממינוס שתיים עד ארבע וסמן נגיש; הקלט שתיים אסור והקלט שלוש נותן חמש.',
      nudge: { target: 'domainHandle', text: 'העבר את הקלט ל־2 ובדוק, ואז ל־3 ובדוק. אפשר לגרור, ללחוץ בכפתורים או להשתמש בחיצים ואנטר.' },
      setup: domainLab
    },
    {
      mode: 'quiz', tA: 'מה באמת שקול לביטוי?',
      sub: 'פשט את ' + fraction('x² − 9', 'x − 3') + ' מעל המספרים הממשיים, בלי לשנות את תחום המקור.',
      tip: 'פרק את המונה להפרש ריבועים. צמצם רק כאשר הגורם במכנה אינו אפס.', btn: 'המשך ←',
      win: 'נכון. הצמצום נותן איקס ועוד שלוש, והערך שלוש נשאר אסור.',
      wrongSay: 'תחום ההגדרה בא מהמכנה המקורי. צמצום אינו מוחק אותו.',
      opts: [
        { t: m('x + 3') + ', לכל מספר ממשי', f: 'הביטוי המצומצם מוגדר גם בשלוש, אך המקור אינו. יש לשמור את התנאי ' + m('x ≠ 3') + '.' },
        { t: m('x + 3, x ≠ 3'), c: true, f: 'נכון: ' + m('x² − 9 = (x − 3)(x + 3)') + '. מצמצמים את הגורם ' + m('x − 3') + ' רק בתנאי ' + m('x ≠ 3') + '.' },
        { t: m('x − 3, x ≠ 3'), f: 'צמצמת את הגורם הלא נכון. המכנה מבטל את ' + m('x − 3') + ', ולכן נשאר ' + m('x + 3') + '.' },
        { t: m('x + 3, x ≠ −3'), f: 'מינוס שלוש מאפס את המונה בלבד, וזה מותר: המכנה שם מינוס שש. המכנה מתאפס דווקא בשלוש.' }
      ],
      hints: ['כתוב את המונה כמכפלת שני גורמים באמצעות הפרש ריבועים.', 'אותו גורם מצטמצם, אבל תחום ההגדרה נשאר ' + m('x ≠ 3') + '.']
    },
    {
      mode: 'scene', tA: 'אותה משוואה — שתי דרכים',
      sub: 'התאם שני מסלולים ל־' + m('x² − 2x − 3 = 0') + '. גרירה, כפתורים או חיצים; Enter או Space בודקים כל מסלול.',
      tip: 'פירוק לגורמים והשלמת ריבוע הם שתי דרכים לאותה קבוצת פתרונות. התאם מקדמים, ואז השווה את שתי התוצאות.',
      cue: 'אמת גם פירוק וגם השלמת ריבוע', cueDone: 'שני המסלולים נותנים מינוס אחת ושלוש. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 426], alt: 'מעבדת מקדמים בשני מסלולים למשוואה איקס בריבוע פחות שתיים איקס פחות שלוש שווה אפס: ידית p לפירוק וידית h להשלמת ריבוע.',
      nudge: { target: 'squareHandle', text: 'במסלול הפירוק בחר p שווה 1; במסלול הריבוע בחר h שווה 1. בדוק את שני המסלולים בכפתורים או באנטר.' }, setup: twoMethodsLab
    },
    {
      mode: 'quiz', tA: 'שתי דרכים, אותם פתרונות',
      sub: 'עבור ' + m('x² − 4x − 5 = 0') + ' מתקבלים ' + m('(x − 5)(x + 1) = 0') + ' וגם ' + m('(x − 2)² = 9') + '. מהם הפתרונות?',
      tip: 'בפירוק מאפסים כל גורם. בריבוע זוכרים שתי אפשרויות לסימן השורש.', btn: 'המשך ←',
      win: 'בדיוק. שני המסלולים נותנים מינוס אחת וחמש.',
      wrongSay: 'בדוק את סימני הגורמים, או כתוב איקס פחות שתיים שווה פלוס או מינוס שלוש.',
      opts: [
        { t: m('x = 1, 5'), f: 'בגורם ' + m('x + 1 = 0') + ' הפתרון הוא מינוס אחת, לא אחת. גם ' + m('2 − 3 = −1') + '.' },
        { t: m('x = −5, 1'), f: 'החלפת את סימני שני הפתרונות. ' + m('x − 5 = 0') + ' נותן חמש ו־' + m('x + 1 = 0') + ' נותן מינוס אחת.' },
        { t: m('x = −1, 5'), c: true, f: 'נכון: מהפירוק מתקבלים מינוס אחת וחמש; מהשלמת ריבוע ' + m('x = 2 ± 3') + ', כלומר אותם שני מספרים.' },
        { t: m('x = −2, 6'), f: 'אלה ' + m('2 ± 4') + ', אבל השורש הריבועי של תשע הוא שלוש. בהצבתם ' + m('(x − 2)² = 16') + ', לא תשע.' }
      ],
      hints: ['השווה כל גורם לאפס; אל תעתיק את המספר שבסוגריים עם אותו סימן.', 'מהשלמת הריבוע: ' + m('x − 2 = ±3') + ', ואז הוסף שתיים לשני האגפים.']
    },
    {
      mode: 'scene', tA: 'חיתוך עם חור אינו פתרון',
      sub: 'הזז את הישר האופקי לגובה 4 ואז ל־5, ובדוק. גרירה, כפתורים או חיצים; Enter או Space מאשרים.',
      tip: 'גרף מציג רק נקודות שבהן הביטוי מוגדר. עיגול ריק מסמן נקודה שאינה שייכת לגרף.',
      cue: 'השווה חיתוך אסור בגובה 4 לחיתוך חוקי בגובה 5', cueDone: 'הגרף והבדיקה האלגברית מסכימים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 380], alt: 'גרף איקס ועוד שתיים עם חור בנקודה שתיים ארבע, וישר אופקי שגובהו ניתן לשינוי. בגובה ארבע אין פתרון, ובגובה חמש יש חיתוך בשלוש חמש.',
      nudge: { target: 'graphHandle', text: 'הגבה את הישר ל־4 ובדוק את החור; אחר כך ל־5 ובדוק את החיתוך. כפתורים וחיצים זמינים לצד הגרירה.' }, setup: graphLab
    },
    {
      mode: 'quiz', tA: 'מהי קבוצת הפתרונות לפי הגרף והתחום?',
      sub: 'פתור ' + fraction('x² − 4', 'x − 2') + ' = ' + m('4') + ' מעל המספרים הממשיים. תחום המקור: ' + m('x ≠ 2') + '.',
      tip: 'לאחר צמצום מתקבל איקס ועוד שתיים שווה ארבע. בדוק אם המועמד נמצא בתחום.', btn: 'המשך ←',
      win: 'נכון. המועמד היחיד הוא שתיים, והוא אסור; לכן קבוצת הפתרונות ריקה.',
      wrongSay: 'החור בגרף אינו חיתוך חוקי. גם אם מצאת מועמד, צריך לבדוק את מכנה המקור.',
      opts: [
        { t: m('x = 2'), f: 'זה המועמד של המשוואה המצומצמת, אבל הוא מאפס את מכנה המקור ולכן נפסל.' },
        { t: 'אין פתרון', c: true, f: 'נכון: ' + m('x + 2 = 4 ⇒ x = 2') + ', אך ' + m('x ≠ 2') + '. הישר בגובה ארבע עובר בחור, לא בנקודה ששייכת לגרף.' },
        { t: m('x = 4'), f: 'ארבע הוא הפלט המבוקש, לא הקלט. במקור בהצבת ארבע מתקבל ' + m('12 ÷ 2 = 6') + ', לא ארבע.' },
        { t: 'כל מספר ממשי פרט לשתיים', f: 'זו קבוצת הקלטים המותרים, לא קבוצת הפתרונות. לדוגמה, שלוש מותר אך נותן חמש, לא ארבע.' }
      ],
      hints: ['פתור קודם את המשוואה המצומצמת ' + m('x + 2 = 4') + '.', 'בדוק את המועמד מול התנאי ' + m('x ≠ 2') + ' ואל תמלא את החור.']
    },
    {
      mode: 'quiz', tA: 'הגשר השלם: תחום ופירוק יחד',
      sub: 'פתור ' + fraction('x² − 4', 'x − 2') + ' = ' + m('x²') + ' מעל המספרים הממשיים. תחום המקור: ' + m('x ≠ 2') + '.',
      tip: 'צמצם בתחום המותר, סדר משוואה ריבועית, מצא שני מועמדים ובדוק כל אחד במקור.', btn: 'לסיכום ←',
      win: 'מצוין. מתקבלים שני מועמדים, אבל רק מינוס אחת שייך לתחום ומקיים את המקור.',
      wrongSay: 'יש שני שלבים שונים: למצוא מועמדים באלגברה ואז לסנן לפי תחום המקור.',
      opts: [
        { t: m('x = −1, 2'), f: 'מצאת נכון את שני שורשי ' + m('(x − 2)(x + 1) = 0') + ', אבל שתיים אסור במכנה המקורי.' },
        { t: m('x = 2') + ' בלבד', f: 'שתיים דווקא נפסל כי מכנה המקור אפס. מינוס אחת חוקי ומקיים את המשוואה.' },
        { t: 'אין פתרון ממשי', f: 'יש פתרון חוקי: בהצבת מינוס אחת מתקבל ' + m('(1 − 4) ÷ (−1 − 2) = 1 = (−1)²') + '.' },
        { t: m('x = −1') + ' בלבד', c: true, f: 'נכון: בתחום המותר ' + m('x + 2 = x² ⇒ x² − x − 2 = 0 ⇒ (x − 2)(x + 1) = 0') + '. שתיים נפסל; מינוס אחת נותן ' + m('−3 ÷ (−3) = 1') + ' בשני האגפים.' }
      ],
      hints: ['אחרי צמצום כתוב ' + m('x² − x − 2 = 0') + ' ופרק לגורמים.', 'המועמדים הם ' + m('x = 2, −1') + '. סנן לפי התחום ובדוק את הנותר במקור.']
    },
    {
      mode: 'finish', tA: 'עברת את הגשר — עם נימוק',
      sub: 'תחום ההגדרה נשמר, שתי דרכים מאמתות זו את זו, וגרף מתאר פתרונות רק בנקודות מותרות.',
      tip: 'כל הכבוד. פתרון בתיכון אינו רק מספר: הוא מספר מותר, נימוק תקף ובדיקה במשוואה המקורית.',
      cue: 'אפשר לשחק שוב ולבדוק את כל הגשר', btn: 'שחק שוב ↻',
      finalLead: 'לפני פתרון קובעים תחום; במהלך הפתרון שומרים שקילות; בסוף מסננים ובודקים:',
      formula: m('x ≠ 2') + ' · ' + m('(x − 3)(x + 1) = 0 ↔ (x − 1)² = 4') + ' · גרף + משוואה + תחום = פתרון תקף'
    }
  ];
  window.NoamGame.boot({
    slug: 'bridge-to-highschool-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'שמירת תחום לאחר צמצום', math: 'x² − 9 = (x − 3)(x + 3), x ≠ 3' },
      { step: 4, name: 'אימות פתרון בשתי דרכים', math: 'x = 2 ± 3 = −1, 5' },
      { step: 6, name: 'שילוב גרף ומשוואה עם תחום', math: 'x + 2 = 4, x ≠ 2 ⇒ ∅' },
      { step: 7, name: 'סינון מועמדים בפתרון משולב', math: '(x − 2)(x + 1) = 0, x ≠ 2 ⇒ x = −1' }
    ]
  });
}());
