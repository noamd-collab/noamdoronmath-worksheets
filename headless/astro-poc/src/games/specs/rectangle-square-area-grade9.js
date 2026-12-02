/** כיתה ט׳ נושא 26 וכיתה ז׳ נושא 18: שטח מול היקף, צלע חסרה, יחידות, הגדלה ומסגרת. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var W = 402, H = 330;
  var GOOD = '#1d7a46', WARM = '#b45309', FRAME = '#fdf0d8';

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(n))); }
  function label(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle"'
      + ' font-family="Secular One, sans-serif" font-size="' + (size || 18) + '" fill="'
      + (colour || P.ink) + '">' + value + '</text>';
  }
  function rect(id, x, y, width, height, fill, stroke) {
    return '<rect id="' + id + '" x="' + x + '" y="' + y + '" width="' + width + '" height="'
      + height + '" fill="' + fill + '" stroke="' + (stroke || P.ink) + '" stroke-width="2.5"/>';
  }
  function handle(id, name, low, high, value, orientation) {
    return '<style>.areaHandle:focus-visible{outline:none}.areaHandle:focus-visible .handleDot'
      + '{stroke:#b45309;stroke-width:7}.areaHandle:focus-visible .focusRing{stroke:#b45309;stroke-width:3}</style>'
      + '<g id="' + id + '" class="areaHandle" tabindex="0" role="slider" aria-label="' + name
      + '" aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value
      + '"' + (orientation ? ' aria-orientation="' + orientation + '"' : '') + ' style="cursor:grab">'
      + '<circle class="focusRing" r="40" fill="transparent" stroke="transparent"/>'
      + '<circle class="handleDot" r="11" fill="' + P.main + '" stroke="#fff" stroke-width="3"/>'
      + '<path d="M-5 0H5M0-5V5" stroke="#fff" stroke-width="2" fill="none"/></g>';
  }
  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function readout(ctx) {
    var box = ctx.extra('<div class="sceneStrip" style="padding:12px;gap:8px">'
      + '<div data-area-readout role="status" aria-live="polite" aria-atomic="true"></div>'
      + '<div style="font-size:13px">אפשר לגרור את הידית או להשתמש בכפתורי פחות ויותר. '
      + 'במקלדת: Tab לידית, חיצים לשינוי, Home או End לקצוות, Enter או רווח לבדיקה. '
      + 'אפשר גם להפעיל כל כפתור ב־Enter או ברווח.</div></div>');
    return box.querySelector('[data-area-readout]');
  }

  /** Shared input plumbing only; each scene below owns a different geometric model. */
  function controls(ctx, cfg) {
    var value = cfg.start, complete = false;
    var node = ctx.el(cfg.id), minus, plus, checkButton;
    // An interactive SVG must expose its child slider, not behave as an atomic image.
    if (ctx.svg) ctx.svg.setAttribute('role', 'group');
    function render() {
      cfg.paint(value);
      attrs(node, { 'aria-valuenow': value, 'aria-valuetext': cfg.describe(value), 'aria-disabled': complete });
      minus.disabled = complete || value === cfg.min;
      plus.disabled = complete || value === cfg.max;
      minus.setAttribute('aria-label', cfg.minus + '; כעת ' + cfg.describe(value));
      plus.setAttribute('aria-label', cfg.plus + '; כעת ' + cfg.describe(value));
    }
    function setValue(next) {
      if (complete) return;
      value = clamp(next, cfg.min, cfg.max);
      render();
      ctx.note(cfg.prompt(value));
    }
    function checkValue() {
      if (complete) return;
      if (value !== cfg.target) {
        ctx.sfx('error');
        ctx.note(cfg.wrong(value));
        return;
      }
      complete = true;
      render();
      checkButton.textContent = 'היעד הושג — אפשר להמשיך';
      checkButton.setAttribute('aria-label', checkButton.textContent);
      ctx.note(cfg.success(value), 'good');
      ctx.solved();
      ctx.sfx('correct');
      ctx.burst(12);
      ctx.say(cfg.win, { mood: 'happy', attn: true });
    }
    minus = ctx.button(cfg.minus, function () { setValue(value - 1); }, { id: cfg.prefix + '-minus', ghost: true });
    plus = ctx.button(cfg.plus, function () { setValue(value + 1); }, { id: cfg.prefix + '-plus', ghost: true });
    checkButton = ctx.button(cfg.check, checkValue, { id: cfg.prefix + '-check', target: cfg.prefix + 'Check' });
    [minus, plus, checkButton].forEach(function (button) {
      button.style.minWidth = '44px';
      button.style.minHeight = '44px';
      button.style.maxWidth = '100%';
      button.style.whiteSpace = 'normal';
    });
    checkButton.setAttribute('aria-label', cfg.check);
    ctx.register(cfg.id, node);
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (delta) { event.preventDefault(); setValue(value + delta); }
      else if (event.key === 'Home') { event.preventDefault(); setValue(cfg.min); }
      else if (event.key === 'End') { event.preventDefault(); setValue(cfg.max); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); checkValue(); }
    });
    ctx.drag(node, {
      move: function (x, y) { setValue(cfg.project(x, y)); },
      end: function () { checkValue(); }
    });
    render();
    ctx.note(cfg.prompt(value));
  }

  /** 6 metres is fixed; the other side is found from 42 square metres. */
  function missingSideScene(ctx) {
    var OX = 111, OY = 40, UNIT = 30, COLS = 6, MAXROWS = 8;
    var html = rect('areaBoundary', OX, OY, COLS * UNIT, 4 * UNIT, P.soft);
    for (var row = 0; row < MAXROWS; row++) {
      for (var col = 0; col < COLS; col++) {
        html += rect('unit-' + row + '-' + col, OX + col * UNIT, OY + row * UNIT, UNIT, UNIT, P.soft, P.line);
      }
    }
    html += label(201, 24, '6 m', 18) + label(79, 125, '', 18)
      + '<text id="sideLength" x="79" y="125" direction="ltr" text-anchor="middle" font-size="18" fill="' + P.ink + '"></text>'
      + '<text id="rectangleArea" x="201" y="109" direction="ltr" text-anchor="middle" font-size="20" font-weight="700" fill="' + P.ink + '"></text>'
      + '<path d="M111 58H129V40" fill="none" stroke="' + P.ink + '" stroke-width="2"/>'
      + handle('sideHandle', 'הצלע המשתנה במטרים; חץ ימינה או למטה מגדיל, Enter או רווח בודק', 3, 8, 4, 'vertical');
    ctx.draw(html);
    var live = readout(ctx);
    controls(ctx, {
      id: 'sideHandle', prefix: 'side', min: 3, max: 8, start: 4, target: 7,
      minus: 'הקטן את הצלע במטר', plus: 'הגדל את הצלע במטר', check: 'בדוק: האם השטח 42 מ״ר?',
      describe: function (b) { return 'צלע ' + b + ' מטרים; שטח ' + (6 * b) + ' מטרים רבועים'; },
      project: function (x, y) { return (y - OY) / UNIT; },
      paint: function (b) {
        attrs(ctx.el('areaBoundary'), { height: b * UNIT });
        for (var r = 0; r < MAXROWS; r++) {
          for (var c = 0; c < COLS; c++) attrs(ctx.el('unit-' + r + '-' + c), { display: r < b ? 'inline' : 'none' });
        }
        attrs(ctx.el('sideHandle'), { transform: 'translate(' + (OX + COLS * UNIT) + ' ' + (OY + b * UNIT) + ')' });
        attrs(ctx.el('sideLength'), { y: OY + b * UNIT / 2 + 6 });
        ctx.el('sideLength').textContent = b + ' m';
        attrs(ctx.el('rectangleArea'), { y: OY + b * UNIT / 2 + 7 });
        ctx.el('rectangleArea').textContent = 'A = ' + (6 * b) + ' m²';
        live.innerHTML = 'כל משבצת היא מטר רבוע אחד. השטח כעת: ' + m('6 × ' + b + ' = ' + (6 * b)) + ' מ״ר.';
        ctx.caption('יעד: ' + m('A = 42') + ' מ״ר; האורך הקבוע הוא ' + m('6') + ' מטרים.');
      },
      prompt: function (b) { return 'מצאו את הצלע החסרה. כעת ' + m('6 × ' + b + ' = ' + (6 * b)) + '. הזיזו ואז בדקו.'; },
      wrong: function (b) { return 'השטח כעת ' + m(String(6 * b)) + ' מ״ר, ולא ' + m('42') + '. הצלע הדרושה היא ' + m('42 ÷ 6') + ' מטרים.'; },
      success: function () { return 'הצלע היא ' + m('42 ÷ 6 = 7') + ' מטרים. בדיקת הצבה: ' + m('6 × 7 = 42') + ' מ״ר.'; },
      win: 'מצאת צלע משטח. חילקת בצלע הידועה ובדקת שוב במכפלה.'
    });
  }

  /** Fixed area 24: lengths from a list; perimeter changes. */
  function samePerimScene(ctx) {
    var OX = 60, OY = 40, U = 20, L = [2, 3, 4, 6, 8, 12];
    ctx.draw(rect('perimRect', OX, OY, 40, 240, P.soft) + '<path id="perimGrid" fill="none" stroke="' + P.line + '" stroke-width="1.5"/>'
      + '<text id="perimTop" x="80" y="28" direction="ltr" text-anchor="middle" font-size="17" fill="' + P.ink + '"></text>'
      + '<text id="perimLeft" x="34" y="160" direction="ltr" text-anchor="middle" font-size="17" fill="' + P.ink + '"></text>'
      + '<text id="perimInfo" x="201" y="316" direction="ltr" text-anchor="middle" font-size="18" font-weight="700" fill="' + P.ink + '"></text>'
      + handle('perimHandle', 'אורך המלבן בשטח 24 סמ״ר; חיצים משנים, Enter או רווח בודק', 0, 5, 0));
    var live = readout(ctx);
    function dims(i) { return { a: L[i], b: 24 / L[i], p: 2 * (L[i] + 24 / L[i]) }; }
    controls(ctx, {
      id: 'perimHandle', prefix: 'perim', min: 0, max: 5, start: 0, target: 3,
      minus: 'האורך הקודם', plus: 'האורך הבא', check: 'בדוק: האם ההיקף הקטן ביותר?',
      describe: function (i) { var d = dims(i); return 'אורך ' + d.a + ', רוחב ' + d.b + ', שטח 24, היקף ' + d.p; },
      project: function (x) {
        var v = (x - OX) / U, best = 0;
        L.forEach(function (n, i) { if (Math.abs(n - v) < Math.abs(L[best] - v)) best = i; });
        return best;
      },
      paint: function (i) {
        var d = dims(i), g = '', k;
        for (k = 1; k < d.a; k++) g += 'M' + (OX + k * U) + ' ' + OY + 'V' + (OY + d.b * U);
        for (k = 1; k < d.b; k++) g += 'M' + OX + ' ' + (OY + k * U) + 'H' + (OX + d.a * U);
        attrs(ctx.el('perimRect'), { width: d.a * U, height: d.b * U });
        ctx.el('perimGrid').setAttribute('d', g);
        attrs(ctx.el('perimHandle'), { transform: 'translate(' + (OX + d.a * U) + ' ' + (OY + d.b * U) + ')' });
        attrs(ctx.el('perimTop'), { x: OX + d.a * U / 2 });
        attrs(ctx.el('perimLeft'), { y: OY + d.b * U / 2 + 6 });
        ctx.el('perimTop').textContent = d.a + ' cm';
        ctx.el('perimLeft').textContent = d.b + ' cm';
        ctx.el('perimInfo').textContent = 'A = 24 cm²   P = ' + d.p + ' cm';
        live.innerHTML = 'כל משבצת היא סמ״ר אחד. מלבן ' + m(d.a + ' × ' + d.b) + ': שטח ' + m('24') + ' סמ״ר, היקף ' + m(String(d.p)) + ' ס״מ.';
        ctx.caption('השטח קבוע: ' + m(d.a + ' × ' + d.b + ' = 24') + '. ההיקף: ' + m('2 × (' + d.a + ' + ' + d.b + ') = ' + d.p) + '.');
      },
      prompt: function (i) { var d = dims(i); return 'כל המלבנים כאן בשטח ' + m('24') + ' סמ״ר. כעת ההיקף ' + m(String(d.p)) + '. מצאו את ההיקף הקטן ביותר ובדקו.'; },
      wrong: function (i) {
        var d = dims(i);
        if (d.p === 20) return 'גם ' + m('4 × 6') + ' הוא היקף ' + m('20') + ', אותו מלבן בהיפוך. הציבו אורך ' + m('6') + ' ובדקו.';
        return 'כאן ההיקף ' + m(String(d.p)) + '. שטח זהה, אבל היקף שונה. נסו מלבן שקרוב יותר לריבוע.';
      },
      success: function () { return 'שטח ' + m('24') + ' נשאר קבוע, וההיקף ' + m('20') + ' הוא הקטן ביותר מבין האפשרויות.'; },
      win: 'אותו שטח, היקפים שונים. שטח הוא הריבועים שבפנים, והיקף הוא הדרך מסביב.'
    });
  }

  /** A square scales in both directions; each tile is one original 4-by-4 square. */
  function scaleSquareScene(ctx) {
    var OX = 82, OY = 50, BASE = 72;
    ctx.draw(rect('scaledSquare', OX, OY, BASE, BASE, P.soft)
      + '<g id="copyGrid"></g>'
      + '<rect x="82" y="50" width="72" height="72" fill="none" stroke="' + WARM + '" stroke-width="3" stroke-dasharray="6 4"/>'
      + '<path d="M82 68H100V50" fill="none" stroke="' + P.ink + '" stroke-width="2"/>'
      + '<text id="squareSideTop" x="118" y="30" direction="ltr" text-anchor="middle" font-size="18" fill="' + P.ink + '"></text>'
      + '<text id="squareSideLeft" x="54" y="92" direction="ltr" text-anchor="middle" font-size="17" fill="' + P.ink + '"></text>'
      + '<text id="squareRatio" x="201" y="314" direction="ltr" text-anchor="middle" font-size="18" fill="' + GOOD + '"></text>'
      + handle('scaleHandle', 'מקדם הגדלת כל צלע בריבוע; חיצים משנים, Enter או רווח בודק', 1, 3, 1));
    var live = readout(ctx);
    controls(ctx, {
      id: 'scaleHandle', prefix: 'scale', min: 1, max: 3, start: 1, target: 2,
      minus: 'הקטן את מקדם ההגדלה', plus: 'הגדל את מקדם ההגדלה', check: 'בדוק: צלע כפולה ושטח פי ארבעה',
      describe: function (k) { return 'מקדם ' + k + '; צלע ' + (4 * k) + ' סנטימטרים; שטח ' + (16 * k * k) + ' סנטימטרים רבועים; יחס שטחים פי ' + (k * k); },
      project: function (x, y) { return ((x - OX) + (y - OY)) / (2 * BASE); },
      paint: function (k) {
        var side = BASE * k, grid = '';
        attrs(ctx.el('scaledSquare'), { width: side, height: side });
        for (var j = 1; j < k; j++) {
          grid += '<path d="M' + (OX + BASE * j) + ' ' + OY + 'V' + (OY + side)
            + ' M' + OX + ' ' + (OY + BASE * j) + 'H' + (OX + side) + '" fill="none" stroke="' + P.line + '" stroke-width="2.5"/>';
        }
        ctx.el('copyGrid').innerHTML = grid;
        attrs(ctx.el('squareSideTop'), { x: OX + side / 2 });
        ctx.el('squareSideTop').textContent = (4 * k) + ' cm';
        attrs(ctx.el('squareSideLeft'), { y: OY + side / 2 + 6 });
        ctx.el('squareSideLeft').textContent = (4 * k) + ' cm';
        attrs(ctx.el('scaleHandle'), { transform: 'translate(' + (OX + side) + ' ' + (OY + side) + ')' });
        ctx.el('squareRatio').textContent = 'A = ' + (16 * k * k) + ' cm²;  A ÷ 16 = ' + (k * k);
        live.innerHTML = 'הריבוע המקורי המקווקו: צלע ' + m('4') + ' ס״מ ושטח ' + m('16')
          + ' סמ״ר. כעת יש ' + m(String(k * k)) + ' עותקים של שטח הריבוע המקורי.';
        ctx.caption('כל צלע גדלה פי ' + m(String(k)) + '; השטח גדל פי ' + m(k + ' × ' + k + ' = ' + (k * k)) + '.');
      },
      prompt: function (k) { return 'הגדילו את צלע הריבוע פי שתיים. כרגע הצלע גדלה פי ' + m(String(k)) + ' והשטח פי ' + m(String(k * k)) + '.'; },
      wrong: function (k) { return 'כאן המקדם הוא ' + m(String(k)) + '. חפשו מקדם ' + m('2') + ': שני עותקים בכל שורה ושתי שורות, כלומר ארבעה עותקים.'; },
      success: function () { return 'הצלע גדלה מ־' + m('4') + ' ל־' + m('8') + ' ס״מ; השטח מ־' + m('16') + ' ל־' + m('64') + ' סמ״ר. היחס הוא ' + m('64 ÷ 16 = 2² = 4') + ', לא שתיים.'; },
      win: 'הצלע הוכפלה, והשטח גדל פי ארבעה. השינוי פועל בשני כיוונים.'
    });
  }

  /** Uniform inset on all four sides of a fixed 12-by-8 rectangle. */
  function frameScene(ctx) {
    var OX = 69, OY = 69, UNIT = 22;
    ctx.draw(rect('outerFrame', OX, OY, 12 * UNIT, 8 * UNIT, FRAME, WARM)
      + rect('innerHole', OX + UNIT, OY + UNIT, 10 * UNIT, 6 * UNIT, '#fff', P.main)
      + label(201, 45, '12 m', 18) + label(41, 164, '8 m', 18)
      + '<line id="thicknessLine" x1="69" y1="157" x2="91" y2="157" stroke="' + WARM + '" stroke-width="4"/>'
      + '<text id="thicknessLabel" x="80" y="189" direction="ltr" text-anchor="middle" font-size="14" fill="' + WARM + '"></text>'
      + '<text id="innerDims" x="201" y="164" direction="ltr" text-anchor="middle" font-size="19" fill="' + P.ink + '"></text>'
      + '<text id="frameArea" x="201" y="289" direction="ltr" text-anchor="middle" font-size="18" fill="' + P.ink + '"></text>'
      + handle('frameHandle', 'עובי המסגרת הפנימית במטרים; חיצים משנים, Enter או רווח בודק', 1, 3, 1));
    var live = readout(ctx);
    controls(ctx, {
      id: 'frameHandle', prefix: 'frame', min: 1, max: 3, start: 1, target: 2,
      minus: 'הקטן את עובי המסגרת במטר', plus: 'הגדל את עובי המסגרת במטר', check: 'בדוק: האם שטח המסגרת 64 מ״ר?',
      describe: function (t) { return 'עובי ' + t + ' מטרים בכל צד; הפתח ' + (12 - 2 * t) + ' על ' + (8 - 2 * t) + ' מטרים; שטח המסגרת ' + (96 - (12 - 2 * t) * (8 - 2 * t)) + ' מטרים רבועים'; },
      project: function (x, y) { return ((x - OX) + (y - OY)) / (2 * UNIT); },
      paint: function (t) {
        var a = 12 - 2 * t, b = 8 - 2 * t, holeArea = a * b, frameArea = 96 - holeArea;
        attrs(ctx.el('innerHole'), { x: OX + t * UNIT, y: OY + t * UNIT, width: a * UNIT, height: b * UNIT });
        attrs(ctx.el('frameHandle'), { transform: 'translate(' + (OX + t * UNIT) + ' ' + (OY + t * UNIT) + ')' });
        attrs(ctx.el('thicknessLine'), { x2: OX + t * UNIT });
        attrs(ctx.el('thicknessLabel'), { x: OX + t * UNIT / 2 });
        ctx.el('thicknessLabel').textContent = 't = ' + t;
        ctx.el('innerDims').textContent = a + ' × ' + b + ' m';
        ctx.el('frameArea').textContent = '96 − ' + holeArea + ' = ' + frameArea + ' m²';
        live.innerHTML = 'מסגרת בעובי אחיד בתוך מלבן. הפתח: ' + m(a + ' × ' + b) + ' מטרים. '
          + 'שטח חיצוני ' + m('96') + ' מ״ר; שטח הפתח ' + m(String(holeArea)) + ' מ״ר; המסגרת ' + m(String(frameArea)) + ' מ״ר.';
        ctx.caption('מפחיתים את העובי פעמיים מכל ממד: ' + m('(12 − 2t)(8 − 2t)') + ' הוא שטח הפתח.');
      },
      prompt: function (t) { return 'מצאו עובי אחיד שנותן מסגרת בשטח ' + m('64') + ' מ״ר. העובי כעת ' + m(String(t)) + ' מטרים; השטח החיצוני נשאר קבוע.'; },
      wrong: function (t) { return 'בעובי ' + m(String(t)) + ' מטרים, שטח המסגרת הוא ' + m(String(96 - (12 - 2 * t) * (8 - 2 * t))) + ' מ״ר. זכרו: הפתח קטן בשני צדדים בכל ממד.'; },
      success: function () { return 'בעובי ' + m('2') + ' מטרים מכל צד, הפתח הוא ' + m('(12 − 4) × (8 − 4) = 8 × 4 = 32') + ' מ״ר. המסגרת: ' + m('96 − 32 = 64') + ' מ״ר.'; },
      win: 'חישבת את הפתח וחיסרת מהמלבן החיצוני. העובי האחיד נלקח משני צדדים בכל ממד.'
    });
  }

  var steps = [
    {
      mode: 'intro', tA: 'שטח מלבן וריבוע — מעמיקים עם אליהו',
      sub: 'צלע חסרה, יחידות, הגדלה ומסגרת — שלושה מודלים שעוזרים להבין שטח לעומק.',
      tip: 'שלום, אני אליהו. היום נחשב לא רק כמה שטח יש, אלא גם איזו צלע חסרה ומה משתנה כשהצלע גדלה.',
      emoji: '▦', eq: m('A = ab') + ' · ' + m('A = s²'),
      note: 'במלבן עם צלעות סמוכות מאונכות, השטח הוא מכפלת האורכים. בריבוע כל הצלעות שוות. משתמשים באותה יחידת אורך לפני הכפל, ומקבלים יחידות ריבועיות.',
      cue: 'כל שרטוט נשלט בגרירה, בכפתורים או במקלדת', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'איזו צלע תיתן 42 מ״ר?',
      sub: 'המלבן באורך 6 מטרים. שנו את הצלע האחרת בגרירה, בכפתורים או בחיצים; Enter או רווח בודק.',
      tip: 'הצלעות הסמוכות מאונכות והאורך נשאר שש. חלקו את השטח המבוקש בשש, ואז בדקו את הצלע בשרטוט.',
      aspect: [W, H], alt: 'מלבן על רשת מטרים, אורך קבוע שש מטרים וצלע משתנה בין שלוש לשמונה. כל משבצת מטר רבוע אחד. הידית בפינה משנה רק את הצלע האנכית.',
      cue: 'מצאו צלע מתאימה ובדקו את השטח', cueDone: 'מצאתם צלע משטח. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'sideHandle', text: 'גרירה, כפתור הגדלה או חץ משנים את הצלע. מצאו שבע מטרים ובדקו.' },
      setup: missingSideScene
    },
    {
      mode: 'scene', tA: 'אותו שטח, היקף אחר',
      sub: 'כל המלבנים בשטח 24 סמ״ר. שנו את האורך בגרירה, בכפתורים (האורך הבא והקודם) או בחיצים; Enter או רווח בודק.',
      tip: 'השטח נשאר 24, אך ההיקף משתנה. חפשו את ההיקף הקטן ביותר: מלבן קרוב לריבוע.',
      aspect: [W, H], alt: 'מלבן בשטח קבוע של 24 סמ״ר על רשת משבצות. הידית בפינה משנה את האורך בין 2 ל־12 והרוחב משתנה בהתאם; מוצגים שטח והיקף.',
      cue: 'מצאו את ההיקף הקטן ביותר ובדקו', cueDone: 'שטח 24, והיקף 20 הקטן ביותר ←', btn: 'המשך ←',
      nudge: { target: 'perimHandle', text: 'גרירה, כפתור או חץ משנים את האורך. חפשו את ההיקף הקטן ביותר.' },
      setup: samePerimScene
    },
    {
      mode: 'quiz', tA: 'שטח או היקף?',
      sub: 'מלבן שאורכו '+m('9')+' ס״מ ורוחבו '+m('4')+' ס״מ. מה שטחו?',
      tip: 'שטח הוא כמה משבצות של סמ״ר נכנסות בפנים. כופלים אורך ברוחב.',
      btn: 'המשך ←', win: 'נכון. '+m('9 × 4 = 36')+' משבצות, כלומר 36 סמ״ר.',
      wrongSay: 'חיברת צלעות? זה היקף. שטח הוא הריבועים שבפנים, ולכן כופלים.',
      opts: [
        { t: m('26')+' סמ״ר', f: m('2 × (9 + 4) = 26')+' הוא ההיקף, והוא נמדד בס״מ. שטח מקבלים בכפל.' },
        { t: m('13')+' סמ״ר', f: m('9 + 4 = 13')+' הוא סכום שתי צלעות בלבד, לא שטח ולא היקף.' },
        { t: m('36')+' סמ״ר', c: true, f: m('9 × 4 = 36')+' משבצות של סמ״ר אחד.' },
        { t: m('72')+' סמ״ר', f: m('72 = 2 × 36')+': הכפלת את השטח. מלבן כזה אינו מכיל 72 משבצות.' }
      ],
      hints: ['חיבור או כפל? שטח הוא הריבועים שבפנים.', 'חשבו '+m('9 × 4')]
    },
    {
      mode: 'quiz', tA: 'צלע חסרה',
      sub: 'שטח מלבן '+m('48')+' סמ״ר ורוחבו '+m('6')+' ס״מ. מה אורכו?',
      tip: 'הפעולה ההפוכה לכפל היא חילוק. בדקו בכפל חזרה.',
      btn: 'המשך ←', win: 'נכון. '+m('48 ÷ 6 = 8')+' ס״מ.',
      wrongSay: 'כדי למצוא צלע חסרה משטח מחלקים בצלע הידועה, ובודקים בכפל.',
      opts: [
        { t: m('8')+' ס״מ', c: true, f: m('48 ÷ 6 = 8')+'. בדיקה: '+m('8 × 6 = 48')+'.' },
        { t: m('42')+' ס״מ', f: m('48 − 6 = 42')+': חיסור אינו הפעולה ההפוכה לכפל.' },
        { t: m('54')+' ס״מ', f: m('48 + 6 = 54')+': חיבור שטח לצלע אינו הגיוני, כי היחידות שונות.' },
        { t: m('288')+' ס״מ', f: m('48 × 6 = 288')+': כפל נותן שטח גדול פי 6, לא את הצלע.' }
      ],
      hints: ['איזו פעולה הפוכה לכפל?', 'חשבו '+m('48 ÷ 6')]
    },
    {
      mode: 'quiz', tA: 'אותו שטח, אותו היקף?',
      sub: 'מלבן א׳ הוא '+m('10 × 3')+' ס״מ ומלבן ב׳ הוא '+m('6 × 5')+' ס״מ. איזה משפט נכון?',
      tip: 'חשבו לכל מלבן שטח ואחר כך היקף.',
      btn: 'המשך ←', win: 'נכון. שני השטחים 30, וההיקפים 26 ו־22.',
      wrongSay: 'שטח לא קובע היקף: חשבו את שניהם לכל מלבן.',
      opts: [
        { t: 'לשניהם אותו שטח ואותו היקף', f: 'השטחים שווים ('+m('30')+'), אך ההיקפים '+m('26')+' ו־'+m('22')+'.' },
        { t: 'שטח ב׳ גדול יותר כי הוא קרוב לריבוע', f: m('6 × 5 = 30 = 10 × 3')+'. קרבה לריבוע משפיעה על ההיקף, לא על השטח כאן.' },
        { t: 'לשניהם שטח '+m('30')+' סמ״ר, והיקף א׳ גדול יותר ('+m('26')+' לעומת '+m('22')+')', c: true, f: m('10 × 3 = 30 = 6 × 5')+'; '+m('2 × 13 = 26')+' ו־'+m('2 × 11 = 22')+'.' },
        { t: 'שטח א׳ גדול יותר כי האורך שלו גדול', f: 'אורך גדול יותר, אבל רוחב קטן יותר; המכפלה זהה.' }
      ],
      hints: ['חשבו '+m('10 × 3')+' ו־'+m('6 × 5')+'.', 'היקף הוא '+m('2 × (a + b)')]
    },
    {
      mode: 'quiz', tA: 'מהיקף לשטח',
      sub: 'היקף ריבוע הוא '+m('36')+' ס״מ. מה שטחו?',
      tip: 'קודם מוצאים צלע מההיקף, ואז כופלים צלע בצלע.',
      btn: 'המשך ←', win: 'נכון. צלע 9, שטח 81 סמ״ר.',
      wrongSay: 'מההיקף מוצאים צלע, ואז שטח הוא צלע כפול צלע.',
      opts: [
        { t: m('9')+' סמ״ר', f: m('9 = 36 ÷ 4')+' הוא אורך הצלע בס״מ, לא השטח.' },
        { t: m('81')+' סמ״ר', c: true, f: 'הצלע '+m('36 ÷ 4 = 9')+', והשטח '+m('9 × 9 = 81')+'.' },
        { t: m('36')+' סמ״ר', f: m('36')+' הוא ההיקף. שטח והיקף אינם אותו דבר.' },
        { t: m('324')+' סמ״ר', f: m('324 = 36 × 9')+': כפלת היקף בצלע. צריך צלע בריבוע.' }
      ],
      hints: ['צלע ריבוע היא רבע מההיקף.', 'חשבו '+m('36 ÷ 4')+' ואז '+m('9 × 9')]
    },
    {
      mode: 'quiz', tA: 'קודם יחידות, אחר כך כפל',
      sub: 'משטח מלבני באורך ' + m('120') + ' ס״מ וברוחב ' + m('80') + ' ס״מ. מה שטחו במטרים רבועים?',
      tip: 'מטר אחד הוא מאה סנטימטרים. אפשר להמיר כל צלע למטרים לפני הכפל, או להמיר שטח בסמ״ר למ״ר לפי עשרת אלפים.',
      btn: 'המשך ←', win: 'נכון. מכפילים 1.2 מטר ב־0.8 מטר, ולכן השטח 0.96 מטר רבוע.',
      wrongSay: 'הבחינו בין יחידת אורך ליחידת שטח: במטר רבוע יש עשרת אלפים סנטימטרים רבועים.',
      opts: [
        { t: m('9600') + ' מ״ר', f: 'המכפלה ' + m('120 × 80 = 9600') + ' נמדדת בסמ״ר, לא במ״ר. יש להמיר את היחידה.' },
        { t: m('0.96') + ' מ״ר', c: true, f: 'האורכים במטרים הם ' + m('120 ÷ 100 = 1.2') + ' ו־' + m('80 ÷ 100 = 0.8') + '. השטח ' + m('1.2 × 0.8 = 0.96') + ' מ״ר; גם ' + m('9600 ÷ 10000 = 0.96') + '.' },
        { t: m('96') + ' מ״ר', f: 'חילקת את ' + m('9600') + ' רק במאה. בהמרת שטח צריך ' + m('100 × 100 = 10000') + ', כי שני האורכים מומרים.' },
        { t: m('2') + ' מ״ר', f: 'חיברת ' + m('1.2 + 0.8 = 2') + '. חיבור צלעות אינו שטח; יש לכפול ' + m('1.2 × 0.8') + '.' }
      ],
      hints: ['המירו כל צלע מסנטימטרים למטרים: חלקו כל אורך במאה.', 'אורך ' + m('1.2') + ' מטר ורוחב ' + m('0.8') + ' מטר. כעת מכפילים, ולא מחברים.']
    },
    {
      mode: 'scene', tA: 'צלע כפולה — כמה שטח?',
      sub: 'הגדילו את הריבוע בגרירת הפינה, בכפתורים או בחיצים. Enter או רווח בודק שהצלע כפולה והשטח פי ארבעה.',
      tip: 'צלע הריבוע המקורי ארבעה סנטימטרים. הפינה משנה את שתי הצלעות באותו מקדם, כך שהצורה נשארת ריבוע.',
      aspect: [W, H], alt: 'ריבוע מקורי מקווקו שצלעו ארבעה סנטימטרים בתוך ריבוע משתנה. חלוקה לרשת מראה כמה עותקים של הריבוע המקורי נכנסים בשטח החדש.',
      cue: 'הגדילו את כל הצלעות פי שתיים ובדקו', cueDone: 'שתי שורות של שני עותקים: פי ארבעה שטח ←', btn: 'המשך ←',
      nudge: { target: 'scaleHandle', text: 'הגדילו את המקדם מאחת לשתיים. בדקו כמה ריבועים מקוריים נכנסים.' },
      setup: scaleSquareScene
    },
    {
      mode: 'quiz', tA: 'משטח ריבועי — בחזרה לצלע',
      sub: 'שטח ריבוע הוא ' + m('81') + ' סמ״ר. מה אורך צלעו?',
      tip: 'צלע היא אורך חיובי. חפשו מספר חיובי שמכפלתו בעצמו היא שמונים ואחת.',
      btn: 'המשך ←', win: 'נכון. תשע כפול תשע הם שמונים ואחת, ולכן אורך הצלע תשעה סנטימטרים.',
      wrongSay: 'שטח ריבוע הוא הצלע בריבוע. כדי לחזור לצלע, מוצאים שורש ריבועי חיובי.',
      opts: [
        { t: m('81') + ' ס״מ', f: 'זהו המספר של השטח, לא של האורך. צלע באורך ' + m('81') + ' תיתן שטח ' + m('81² = 6561') + ' סמ״ר.' },
        { t: m('18') + ' ס״מ', f: 'הכפלת את השורש בשתיים. צלע ' + m('18') + ' נותנת ' + m('18² = 324') + ' סמ״ר, ולא ' + m('81') + '.' },
        { t: m('9') + ' ס״מ', c: true, f: 'לריבוע ' + m('s² = 81') + '. אורך צלע חיובי, לכן ' + m('s = √81 = 9') + ' ס״מ. בדיקה: ' + m('9 × 9 = 81') + ' סמ״ר.' },
        { t: m('40.5') + ' ס״מ', f: 'חילקת את השטח בשתיים במקום למצוא שורש. צלע ' + m('40.5') + ' נותנת ' + m('40.5² = 1640.25') + ' סמ״ר.' }
      ],
      hints: ['איזה מספר חיובי כפול עצמו נותן שמונים ואחת?', 'אורך הצלע הוא ' + m('√81') + ', לא ' + m('81 ÷ 2') + '.']
    },
    {
      mode: 'scene', tA: 'המלבן קבוע, המסגרת משתנה',
      sub: 'מלבן חיצוני 12 על 8 מטרים. שנו עובי אחיד פנימי בגרירה, בכפתורים או בחיצים; Enter או רווח בודק שטח מסגרת 64 מ״ר.',
      tip: 'המסגרת נמצאת בתוך המלבן, לאורך כל ארבעת הצדדים ובאותו עובי. מכל ממד של הפתח יורד העובי פעמיים.',
      aspect: [W, H], alt: 'מלבן חיצוני קבוע של שנים עשר על שמונה מטרים, מסגרת צבועה ופתח מלבני במרכז. הידית בפינה הפנימית משנה את העובי האחיד בכל ארבעת הצדדים.',
      cue: 'חפשו עובי שנותן מסגרת בשטח 64 מ״ר ובדקו', cueDone: 'שטח חיצוני פחות שטח הפתח: 64 מ״ר ←', btn: 'המשך ←',
      nudge: { target: 'frameHandle', text: 'שנו את העובי לשני מטרים וחשבו את שטח הפתח לפני החיסור.' },
      setup: frameScene
    },
    {
      mode: 'quiz', tA: 'כל צלע גדלה פי שלושה',
      sub: 'צלע ריבוע היא ' + m('5') + ' ס״מ. מגדילים את כל הצלעות פי ' + m('3') + ', ושומרים על ריבוע. פי כמה גדל השטח?',
      tip: 'הצלע החדשה חמש עשרה. השוו את השטח החדש לישן, או כפלו את מקדם ההגדלה בעצמו.',
      btn: 'המשך ←', win: 'מצוין. יחס השטחים הוא שלוש בריבוע: פי תשעה, ולא פי שלושה.',
      wrongSay: 'השינוי בצלע פועל גם לאורך וגם לרוחב. לכן יחס השטחים הוא ריבוע מקדם ההגדלה.',
      opts: [
        { t: 'פי ' + m('3'), f: 'זה יחס הצלעות. שטח הריבוע תלוי בשני אורכים, ולכן ' + m('3 × 3 = 9') + ', ולא שלוש.' },
        { t: 'פי ' + m('6'), f: 'חיברת ' + m('3 + 3') + '. כדי לחשב יחס שטחים מכפילים את יחסי האורך והרוחב, ולא מחברים.' },
        { t: 'פי ' + m('27'), f: 'זה ' + m('3³') + ', שמתאים להגדלה בשלושה ממדים בחישוב נפח. כאן מחשבים שטח בשני ממדים.' },
        { t: 'פי ' + m('9'), c: true, f: 'השטח הישן ' + m('5² = 25') + ' סמ״ר; הצלע החדשה ' + m('3 × 5 = 15') + ' ס״מ והשטח החדש ' + m('15² = 225') + ' סמ״ר. היחס ' + m('225 ÷ 25 = 9 = 3²') + '.' }
      ],
      hints: ['חשבו את השטח המקורי ואת השטח לאחר ההגדלה. האורך החדש הוא חמש עשרה.', 'מקדם שלוש בכל אחד משני הכיוונים נותן ' + m('3 × 3') + ' ביחס השטחים.']
    },
    {
      mode: 'quiz', tA: 'שטח המסגרת, לא שטח הפתח',
      sub: 'מלבן חיצוני באורך ' + m('14') + ' מטר וברוחב ' + m('10') + ' מטר. בתוכו מסגרת בעובי אחיד ' + m('2') + ' מטר לאורך כל ארבעת הצדדים. מה שטח המסגרת?',
      tip: 'המסגרת כולה פנימית. הפתח המרכזי מלבני: הורידו ארבעה מטרים מכל ממד, וחסרו את שטח הפתח מהשטח החיצוני.',
      btn: 'לסיכום ←', win: 'נכון. השטח החיצוני 140, הפתח 60, והמסגרת 80 מטרים רבועים.',
      wrongSay: 'העובי יורד משני הצדדים בכל ממד. חשבו את הפתח ואז חסרו אותו מהמלבן החיצוני.',
      opts: [
        { t: m('80') + ' מ״ר', c: true, f: 'החיצוני ' + m('14 × 10 = 140') + ' מ״ר. הפתח ' + m('(14 − 2 × 2)(10 − 2 × 2) = 10 × 6 = 60') + ' מ״ר. המסגרת ' + m('140 − 60 = 80') + ' מ״ר.' },
        { t: m('60') + ' מ״ר', f: 'זה שטח הפתח ' + m('10 × 6 = 60') + '. המסגרת היא מה שנותר: ' + m('140 − 60 = 80') + ' מ״ר.' },
        { t: m('44') + ' מ״ר', f: 'החישוב ' + m('140 − (14 − 2)(10 − 2) = 44') + ' מוריד את העובי רק פעם אחת מכל ממד. המסגרת נמצאת משני הצדדים, לכן צריך להוריד ' + m('2 × 2 = 4') + ' מכל ממד.' },
        { t: m('140') + ' מ״ר', f: 'זה שטח כל המלבן החיצוני. הוא כולל גם את הפתח, שאינו חלק מהמסגרת. צריך לחסר את שטח הפתח.' }
      ],
      hints: ['הפתח קטן בארבעה מטרים מהאורך החיצוני וגם בארבעה מטרים מהרוחב החיצוני.', 'שטח הפתח הוא ' + m('10 × 6') + '. חשבו ' + m('14 × 10 − 10 × 6') + '.']
    },
    {
      mode: 'finish', tA: 'שטח, צלע ויחס — חיברתם הכול',
      sub: 'יחידות ריבועיות, חילוץ צלע, ריבוע מקדם ההגדלה וחיסור פתח ממלבן חיצוני.',
      tip: 'כל הכבוד! תמיד בודקים יחידות, צורה ונתונים לפני הכפל. במסגרות, שימו לב לשני הצדדים בכל ממד.',
      cue: 'אפשר לשחק שוב ולחזק את ארבע המיומנויות', btn: 'שחקו שוב ↻',
      finalLead: 'למלבן ולריבוע עם אורכים חיוביים באותה יחידה; בהגדלה אחידה עם מקדם חיובי; ולמסגרת פנימית אחידה עם פתח חיובי:',
      formula: 'מלבן: ' + m('A = ab, b = A ÷ a') + ' · ריבוע: ' + m('A = s², s = √A')
        + ' · יחס שטחים: ' + m('k²') + ' · מסגרת: ' + m('ab − (a − 2t)(b − 2t), 0 < 2t < min(a,b)')
        + ' · שטח = אורך × רוחב; ריבוע: צלע × צלע; צלע חסרה = שטח ÷ הצלע הידועה; היקף הוא סכום הצלעות, לכן אותו שטח יכול לבוא עם היקפים שונים.'
    }
  ];

  window.NoamGame.boot({
    slug: 'rectangle-square-area-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 3, name: 'הבחנה בין שטח להיקף', math: '9 × 4 = 36' },
      { step: 4, name: 'מציאת צלע חסרה במלבן משטחו', math: '48 ÷ 6 = 8' },
      { step: 5, name: 'השוואת מלבנים באותו שטח', math: '26 > 22' },
      { step: 6, name: 'שטח ריבוע מהיקפו', math: '9 × 9 = 81' },
      { step: 7, name: 'חישוב שטח והמרת יחידות ריבועיות', math: '1.2 × 0.8 = 0.96' },
      { step: 9, name: 'מציאת צלע ריבוע משטחו', math: '√81 = 9' },
      { step: 11, name: 'יחס שטחים בשינוי צלע', math: '3² = 9' },
      { step: 12, name: 'חישוב שטח מסגרת אחידה', math: '140 − 60 = 80' }
    ]
  });
}());
