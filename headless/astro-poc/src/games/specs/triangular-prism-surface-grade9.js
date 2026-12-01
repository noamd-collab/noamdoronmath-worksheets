/** שטח פנים של מנסרה משולשת ישרה: התאמת פריסה, מעטפת ותקציב שטח. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var GOOD = '#1d7a46', WARM = '#f59e0b', BASE = '#fdf0d8';
  var W = 402, H = 354;

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function label(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function heb(x, y, value, size) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" text-anchor="middle" font-family="Heebo, sans-serif" font-size="' + (size || 13) + '" font-weight="700" fill="' + PAL.ink + '">' + value + '</text>';
  }
  function polygon(id, points, fill, opacity) {
    return '<polygon' + (id ? ' id="' + id + '"' : '') + ' points="' + points + '" fill="' + fill + '" fill-opacity="' + (opacity || 1) + '" stroke="' + PAL.dark + '" stroke-width="2" stroke-linejoin="round"/>';
  }
  function sceneStyle() {
    return '<style>.tpHandle:focus-visible{outline:none}.tpHandle:focus-visible .tpDot{stroke:#f59e0b;stroke-width:6}#sceneRow button{min-width:44px;min-height:48px;white-space:normal}#sceneRow button:focus-visible{outline:3px solid #1d4ed8;outline-offset:3px}</style>';
  }
  function handleMarkup(id, labelText, lo, hi, start) {
    return '<g id="' + id + '" class="tpHandle" tabindex="0" role="slider" aria-label="' + labelText + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + start + '" aria-orientation="horizontal" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="tpDot" r="12" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>'
      + '<path d="M-6 0 H6 M-3 -4 L-7 0 L-3 4 M3 -4 L7 0 L3 4" fill="none" stroke="#fff" stroke-width="1.5"/></g>';
  }
  function readout(ctx, text) {
    return ctx.extra('<div class="sceneStrip" style="padding:10px;gap:8px;flex-wrap:wrap"><b>' + text + '</b><span data-tp-live role="status" aria-live="polite" style="line-height:1.6"></span></div>').querySelector('[data-tp-live]');
  }

  /** Each actual model shares one input route: drag, visible buttons and keyboard. */
  function wireModel(ctx, cfg) {
    var value = cfg.start, complete = false;
    var handleNode = ctx.el(cfg.id);
    function paintModel() {
      var p = cfg.position(value);
      handleNode.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      handleNode.setAttribute('aria-valuenow', String(value));
      handleNode.setAttribute('aria-valuetext', cfg.valueText(value));
      cfg.paint(value);
    }
    function changeModel(n) {
      if (complete) return;
      value = clamp(Math.round(n), cfg.min, cfg.max);
      paintModel();
    }
    function checkModel() {
      if (complete) return;
      if (cfg.valid(value)) {
        complete = true;
        ctx.note(cfg.success(value), 'good');
        ctx.sfx('correct');
        ctx.solved();
        ctx.say(cfg.win, { mood: 'happy', attn: true });
      } else {
        ctx.note(cfg.failure(value));
        ctx.sfx('error');
      }
    }
    var minusButton = ctx.button(cfg.minusLabel, function () { changeModel(value - 1); }, { id: cfg.prefix + '-minus', ghost: true });
    var plusButton = ctx.button(cfg.plusLabel, function () { changeModel(value + 1); }, { id: cfg.prefix + '-plus', ghost: true });
    var checkButton = ctx.button(cfg.checkLabel, checkModel, { id: cfg.prefix + '-check' });
    [minusButton, plusButton, checkButton].forEach(function (buttonNode) {
      buttonNode.setAttribute('aria-label', buttonNode.textContent);
    });
    ctx.register(cfg.prefix + 'Controls', checkButton);
    handleNode.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); changeModel(value + delta); }
      else if (event.key === 'Home') { event.preventDefault(); changeModel(cfg.min); }
      else if (event.key === 'End') { event.preventDefault(); changeModel(cfg.max); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); checkModel(); }
    });
    ctx.drag(handleNode, {
      move: function (x, y) { changeModel(cfg.fromPoint(x, y)); },
      end: checkModel
    });
    paintModel();
  }

  /** Genuine net: a 5,5,6 triangle attaches to the two edges of the 6-by-4 face. */
  function fitNetScene(ctx) {
    ctx.draw(sceneStyle()
      + polygon('', '38,110 146,110 92,38', BASE)
      + polygon('', '38,182 146,182 92,254', BASE)
      + '<path d="M92 38 V110 M92 182 V254" stroke="' + PAL.dark + '" stroke-dasharray="4 3" fill="none"/>'
      + '<path d="M92 102 H100 V110 M92 190 H100 V182" stroke="' + PAL.dark + '" fill="none"/>'
      + label(53,70,'5',14) + label(131,70,'5',14) + label(107,96,'h = 4',12)
      + label(92,130,'6',14) + label(92,224,'B = 12',14)
      + '<rect x="38" y="110" width="108" height="72" fill="' + PAL.soft + '" stroke="' + PAL.dark + '" stroke-width="2"/>'
      + '<rect x="146" y="110" width="90" height="72" fill="' + PAL.soft + '" stroke="' + PAL.dark + '" stroke-width="2"/>'
      + '<rect id="fitFace" x="236" y="110" width="72" height="72" fill="' + PAL.line + '" stroke="' + PAL.dark + '" stroke-width="2"/>'
      + label(92,153,'6 × 4',15) + label(191,153,'5 × 4',15)
      + '<text id="fitArea" x="272" y="153" direction="ltr" text-anchor="middle" font-size="15" fill="' + PAL.ink + '"></text>'
      + heb(271,48,'התאם את המלבן השלישי') + label(271,76,'H = 4',17)
      + '<text id="stripLength" x="268" y="220" direction="ltr" text-anchor="middle" font-size="16" fill="' + PAL.ink + '"></text>'
      + '<line x1="94" y1="307" x2="308" y2="307" stroke="' + PAL.line + '" stroke-width="5"/>'
      + label(94,282,'4',16) + label(201,282,'5',16) + label(308,282,'6',16)
      + handleMarkup('widthHandle', 'רוחב פאת הצד השלישית בסנטימטרים; חיצים לשינוי, Enter או רווח לבדיקה', 4, 6, 4));
    var liveNode = readout(ctx, 'התאמת הצלעות לפריסה');
    wireModel(ctx, {
      id: 'widthHandle', prefix: 'width', min: 4, max: 6, start: 4,
      minusLabel: 'הקטן את רוחב המלבן ב־1', plusLabel: 'הגדל את רוחב המלבן ב־1', checkLabel: 'בדוק את התאמת הפריסה',
      position: function (n) { return { x: 94 + (n - 4) * 107, y: 307 }; },
      fromPoint: function (x) { return 4 + (x - 94) / 107; },
      valueText: function (n) { return 'רוחב ' + n + ' ס״מ; צלע הבסיס המתאימה היא 5 ס״מ'; },
      paint: function (n) {
        ctx.el('fitFace').setAttribute('width', n * 18);
        ctx.el('fitFace').setAttribute('fill', n === 5 ? PAL.soft : PAL.line);
        ctx.el('fitArea').setAttribute('x', 236 + n * 9);
        ctx.el('fitArea').textContent = n + ' × 4';
        ctx.el('stripLength').textContent = '6 + 5 + ' + n + ' = ' + (11 + n);
        liveNode.textContent = 'רוחב המלבן: ' + n + ' ס״מ. שני המשולשים חופפים; צלעות כל אחד 5, 5, 6 ס״מ.';
        ctx.caption('כל רוחב מלבן שווה לצלע אחת של הבסיס; גובה כל מלבן הוא ' + m('H = 4') + ' ס״מ.');
        ctx.note(n === 5 ? 'שלושת הרוחבים מתאימים לצלעות הבסיס. בדוק את הפריסה.' : 'המשולש קבוע. מלבן שרוחבו שונה מ־5 לא מתאים לצלע השלישית.');
      },
      valid: function (n) { return n === 5; },
      success: function () { return 'פריסה מתאימה: שני משולשים ושלושה מלבנים ברוחבים ' + m('6, 5, 5') + '. המעטפת ' + m('16 × 4 = 64') + ' סמ״ר; שני הבסיסים ' + m('2 × 12 = 24') + ' סמ״ר.'; },
      failure: function (n) { return 'כרגע סכום הרוחבים ' + m(String(11 + n)) + ' ס״מ, אך היקף הבסיס ' + m('6 + 5 + 5 = 16') + ' ס״מ. התאם את המלבן השלישי לצלע 5.'; },
      win: 'יפה. הפריסה חייבת להתאים לצלעות הבסיס, ולא רק להיראות כמו חמש פאות.'
    });
  }

  /** A clipped sleeve grows continuously through widths 5,12,13; no bases included. */
  function unwrapScene(ctx) {
    var lengths = [5,12,13], starts = [0,5,17], svg = sceneStyle();
    svg += polygon('', '48,128 88,128 48,32', BASE)
      + '<path d="M48 116 H60 V128" fill="none" stroke="' + PAL.dark + '" stroke-width="2"/>'
      + label(68,148,'5',14) + label(30,82,'12',14) + label(85,80,'13',14)
      + heb(236,44,'בסיס ישר־זווית קבוע') + label(236,72,'P = 5 + 12 + 13 = 30',14)
      + label(236,103,'h = 12, H = 7',17) + heb(236,130,'גובה המנסרה אינו גובה המשולש',12);
    lengths.forEach(function (len, i) {
      var x = 48 + starts[i] * 8;
      svg += '<rect x="' + x + '" y="164" width="' + (len * 8) + '" height="56" fill="#fff" stroke="' + PAL.dark + '" stroke-width="2"/>'
        + '<rect id="sleeve' + i + '" x="' + x + '" y="164" width="0" height="56" fill="' + PAL.soft + '"/>'
        + label(x + len * 4,197,len + ' × 7', i === 0 ? 12 : 15)
        + label(x + len * 4,241,String(len),14);
    });
    svg += '<line id="seam" x1="88" y1="158" x2="88" y2="226" stroke="' + GOOD + '" stroke-width="3"/>'
      + heb(201,335,'רק שלוש פאות הצד — בלי שני הבסיסים',13)
      + '<line x1="50" y1="282" x2="350" y2="282" stroke="' + PAL.line + '" stroke-width="5"/>'
      + label(50,264,'0',12) + label(350,264,'30',12)
      + handleMarkup('unwrapHandle', 'אורך מעטפת שנפרסה בסנטימטרים; חיצים לשינוי, Enter או רווח לבדיקה',0,30,5);
    ctx.draw(svg);
    var liveNode = readout(ctx, 'פתיחת המעטפת לרצועה');
    wireModel(ctx, {
      id: 'unwrapHandle', prefix: 'unwrap', min: 0, max: 30, start: 5,
      minusLabel: 'קפל סנטימטר אחד של מעטפת', plusLabel: 'פרוס סנטימטר נוסף של מעטפת', checkLabel: 'בדוק את המעטפת השלמה',
      position: function (n) { return { x: 50 + n * 10, y: 282 }; },
      fromPoint: function (x) { return (x - 50) / 10; },
      valueText: function (n) { return 'נפרסו ' + n + ' מתוך 30 ס״מ; שטח הרצועה שנפרסה ' + n * 7 + ' סמ״ר'; },
      paint: function (n) {
        lengths.forEach(function (len, i) { ctx.el('sleeve' + i).setAttribute('width', clamp(n - starts[i],0,len) * 8); });
        ctx.el('seam').setAttribute('x1',48 + n * 8); ctx.el('seam').setAttribute('x2',48 + n * 8);
        liveNode.textContent = 'אורך שנפרס: ' + n + ' ס״מ מתוך 30. גובה הרצועה 7 ס״מ. השטח שנפרס: ' + n * 7 + ' סמ״ר.';
        ctx.caption('שטח הרצועה שנפרסה: ' + m(n + ' × 7 = ' + n * 7) + ' סמ״ר.');
        ctx.note(n === 30 ? 'כל שלושת המלבנים נפרסו. בדוק את שטח המעטפת, בלי להוסיף בסיסים.' : 'הצבע מראה את החלק שכבר נפרס. פרוס עד שכל שלוש פאות הצד יהיו צבועות.');
      },
      valid: function (n) { return n === 30; },
      success: function () { return 'מעטפת שלמה: ' + m('L = (5 + 12 + 13) × 7 = 30 × 7 = 210') + ' סמ״ר. שלושת המלבנים תורמים ' + m('35 + 84 + 91 = 210') + '.'; },
      failure: function (n) { return 'נפרס רק אורך ' + m(String(n)) + ' ס״מ מתוך היקף ' + m('30') + '. השטח ' + m(String(n * 7)) + ' סמ״ר עדיין אינו שטח המעטפת כולה.'; },
      win: 'בדיוק. רוחבי המלבנים מצטרפים להיקף הבסיס, והגובה המשותף הוא גובה המנסרה הישרה.'
    });
  }

  /** Moving the rear base changes a real prism model and its surface-area budget. */
  function surfaceBudgetScene(ctx) {
    ctx.draw(sceneStyle()
      + polygon('backBase','102,196 202,196 152,76',BASE,0.55)
      + polygon('sideLeft','54,212 104,92 152,76 102,196',PAL.line,0.9)
      + polygon('sideSlope','104,92 154,212 202,196 152,76',PAL.soft,0.9)
      + polygon('sideBottom','54,212 154,212 202,196 102,196',PAL.soft,0.6)
      + polygon('frontBase','54,212 154,212 104,92',BASE,0.95)
      + '<path d="M104 92 V212 M104 204 H112 V212" fill="none" stroke="' + PAL.dark + '" stroke-dasharray="4 3"/>'
      + label(104,233,'b = 10',14) + label(69,150,'13',14) + label(140,150,'13',14)
      + label(112,187,'h = 12',12) + label(104,121,'B = 60',14)
      + '<text id="solidHeight" x="212" y="197" direction="ltr" text-anchor="middle" font-size="16" fill="' + PAL.ink + '"></text>'
      + heb(270,26,'מנסרה ישרה וסגורה',13)
      + '<rect x="40" y="267" width="51" height="24" fill="' + BASE + '" stroke="' + PAL.dark + '"/>'
      + '<rect x="91" y="267" width="51" height="24" fill="' + BASE + '" stroke="' + PAL.dark + '"/>'
      + '<rect id="lateralBudget" x="142" y="267" width="61.2" height="24" fill="' + PAL.soft + '" stroke="' + PAL.dark + '"/>'
      + '<line x1="295" y1="248" x2="295" y2="303" stroke="' + GOOD + '" stroke-width="3" stroke-dasharray="5 3"/>'
      + label(295,244,'A = 300',15,GOOD)
      + label(91,315,'2B = 120',14) + '<text id="budgetLabel" x="201" y="315" direction="ltr" text-anchor="middle" font-size="14" fill="' + PAL.ink + '"></text>'
      + handleMarkup('surfaceHandle','גובה המנסרה הישרה בסנטימטרים; חיצים לשינוי, Enter או רווח לבדיקה',2,6,2));
    var liveNode = readout(ctx, 'יעד: שטח פנים של 300 סמ״ר');
    wireModel(ctx, {
      id: 'surfaceHandle', prefix: 'surface', min: 2, max: 6, start: 2,
      minusLabel: 'הקטן את גובה המנסרה ב־1', plusLabel: 'הגדל את גובה המנסרה ב־1', checkLabel: 'בדוק את שטח הפנים הכולל',
      position: function (n) { return { x: 154 + n * 24, y: 212 - n * 8 }; },
      fromPoint: function (x,y) { return ((x - 154) * 24 - (y - 212) * 8) / 640; },
      valueText: function (n) { return 'גובה המנסרה ' + n + ' ס״מ; מעטפת ' + n * 36 + ' סמ״ר; שטח פנים כולל ' + (120 + n * 36) + ' סמ״ר'; },
      paint: function (n) {
        var ax = 54 + n * 24, bx = 154 + n * 24, cx = 104 + n * 24;
        var ay = 212 - n * 8, cy = 92 - n * 8;
        ctx.el('backBase').setAttribute('points',ax + ',' + ay + ' ' + bx + ',' + ay + ' ' + cx + ',' + cy);
        ctx.el('sideLeft').setAttribute('points','54,212 104,92 ' + cx + ',' + cy + ' ' + ax + ',' + ay);
        ctx.el('sideSlope').setAttribute('points','104,92 154,212 ' + bx + ',' + ay + ' ' + cx + ',' + cy);
        ctx.el('sideBottom').setAttribute('points','54,212 154,212 ' + bx + ',' + ay + ' ' + ax + ',' + ay);
        ctx.el('solidHeight').setAttribute('x',171 + n * 12);
        ctx.el('solidHeight').setAttribute('y',225 - n * 4);
        ctx.el('solidHeight').textContent = 'H = ' + n;
        ctx.el('lateralBudget').setAttribute('width',n * 36 * 0.85);
        ctx.el('lateralBudget').setAttribute('fill',n === 5 ? '#ddf6e5' : PAL.soft);
        ctx.el('budgetLabel').textContent = 'L = 36 × ' + n + ' = ' + n * 36;
        liveNode.textContent = 'גובה המנסרה: ' + n + ' ס״מ. שני בסיסים: 120 סמ״ר. מעטפת: ' + n * 36 + ' סמ״ר. שטח פנים: ' + (120 + n * 36) + ' סמ״ר.';
        ctx.caption(m('A = 2B + P × H = 120 + 36 × ' + n + ' = ' + (120 + n * 36)) + ' סמ״ר.');
        ctx.note(n === 5 ? 'הסכום הגיע לקו היעד. בדוק את שטח הפנים הכולל.' : 'שני הבסיסים נשארים קבועים. שינוי גובה המנסרה משנה רק את שלושת מלבני המעטפת.');
      },
      valid: function (n) { return n === 5; },
      success: function () { return 'נכון: ' + m('B = 10 × 12 ÷ 2 = 60') + ', ' + m('P = 13 + 13 + 10 = 36') + '. אחרי שני הבסיסים נשאר ' + m('300 − 120 = 180') + ' סמ״ר למעטפת, ולכן ' + m('H = 180 ÷ 36 = 5') + ' ס״מ.'; },
      failure: function (n) { return 'כרגע שטח הפנים ' + m(String(120 + n * 36)) + ' סמ״ר. הפחת מהיעד שני בסיסים: ' + m('300 − 2 × 60 = 180') + ', ואז חלק בהיקף ' + m('36') + '.'; },
      win: 'מצוין. מצאת גובה מתוך שטח פנים, תוך שמירה על שני הבסיסים בחישוב.'
    });
  }

  var steps = [
    {
      mode: 'intro', tA: 'שטח פנים של מנסרה משולשת עם אליהו',
      sub: 'משטח הבסיס אל הפריסה: שלוש פאות צד ועוד שני בסיסים.',
      tip: 'שלום, אני אליהו. נחשב שטח פנים של מנסרה משולשת ישרה וסגורה. אנחנו מודדים את הפאות, לא את מה שבתוך הגוף.',
      emoji: '📐', eq: m('A = 2B + P × H'),
      note: 'בכל המשימות המנסרה ישרה: מקצועות הצד מאונכים למישורי הבסיסים, ולכן פאות הצד מלבניות. B הוא שטח בסיס אחד, P היקף הבסיס ו־H גובה המנסרה. שתי פאות הבסיס כלולות בשטח הפנים.',
      cue: 'נרכיב פריסה מתאימה', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'מתאימים פריסה לצלעות הבסיס',
      sub: 'גרור את הידית או שנה רוחב בכפתורים ובחיצים. Enter או Space, או כפתור הבדיקה, בודקים את ההתאמה.',
      tip: 'הבסיסים הם משולשים שווי־שוקיים חופפים, עם צלעות 5, 5, 6 ס״מ וגובה 4 ס״מ לבסיס 6. כל מלבן צד מתאים לצלע אחת. גובה המנסרה גם הוא 4 ס״מ, אך זה נתון נפרד.',
      aspect: [W,H], alt: 'פריסה של מנסרה משולשת ישרה: שני משולשים בעלי צלעות 5, 5, 6 וגובה 4, ושלושה מלבנים שגובהם 4. רוחב המלבן השלישי משתנה בין 4 ל־6 באמצעות ידית נגישה.',
      cue: 'התאם את המלבן השלישי לצלע שנותרה', cueDone: 'הפריסה מתאימה לכל שלוש הצלעות', btn: 'המשך ←',
      nudge: { target: 'widthControls', text: 'רוחבי שני המלבנים הראשונים הם 6 ו־5. התאם את השלישי לצלע 5, ואז בדוק.' }, setup: fitNetScene
    },
    {
      mode: 'quiz', tA: 'מהו שטח הפנים של הפריסה?',
      sub: 'מנסרה ישרה וסגורה: צלעות הבסיס ' + m('5, 5, 6') + ' ס״מ; גובה המשולש לצלע 6 הוא ' + m('4') + ' ס״מ; גובה המנסרה ' + m('H = 4') + ' ס״מ.',
      tip: 'חשב בסיס משולש אחד, כפול שניים, והוסף את שלושת מלבני הצד. אל תשמיט בסיס ואל תשכח לחצות את מכפלת הבסיס בגובה המשולש.',
      btn: 'המשך ←', win: 'נכון. חיברת שני בסיסים ושלוש פאות צד — כל פאה פעם אחת.', wrongSay: 'הפריסה כוללת שני משולשים. שטח משולש הוא מחצית מכפלת בסיסו בגובה המאונך לו.',
      opts: [
        { t: m('64') + ' סמ״ר', f: 'זהו רק שטח המעטפת: ' + m('(5 + 5 + 6) × 4 = 64') + '. חסרים שני בסיסים בשטח ' + m('24') + ' סמ״ר יחד.' },
        { t: m('88') + ' סמ״ר', c: true, f: 'נכון: כל בסיס ' + m('6 × 4 ÷ 2 = 12') + ' סמ״ר. סכום כל הפאות ' + m('2 × 12 + 6 × 4 + 5 × 4 + 5 × 4 = 88') + ' סמ״ר.' },
        { t: m('76') + ' סמ״ר', f: 'זהו ' + m('64 + 12 = 76') + ': מעטפת ובסיס אחד. במנסרה הסגורה יש שני בסיסים.' },
        { t: m('112') + ' סמ״ר', f: 'כאן חושב כל בסיס כמלבן: ' + m('64 + 2 × 24 = 112') + '. כל בסיס משולש הוא מחצית ' + m('6 × 4') + ', כלומר 12 סמ״ר.' }
      ],
      hints: ['בפריסה יש שלושה מלבנים ושני משולשים חופפים.', 'שטח בסיס אחד הוא ' + m('12') + ' סמ״ר. המעטפת היא ' + m('16 × 4 = 64') + ' סמ״ר.']
    },
    {
      mode: 'scene', tA: 'פותחים רק את המעטפת',
      sub: 'פרוס את הרצועה בגרירה, בכפתורים או בחיצים עד אורך ההיקף. Enter או Space, או כפתור הבדיקה, בודקים את המעטפת.',
      tip: 'הבסיס הוא משולש ישר־זווית עם ניצבים 5 ו־12 והיתר 13 ס״מ. גובה המנסרה הישרה הוא 7 ס״מ. לכן גובה כל מלבן צד הוא 7, לא 12.',
      aspect: [W,H], alt: 'משולש בסיס ישר־זווית בעל צלעות 5, 12, 13. שלושה מלבנים ברוחבים אלה ובגובה 7 נצבעים בהדרגה כשהידית פורסת רצועת מעטפת עד אורך 30. שני הבסיסים אינם ברצועה.',
      cue: 'פרוס את שלוש פאות הצד בלבד', cueDone: 'המעטפת היא היקף הבסיס כפול גובה המנסרה', btn: 'המשך ←',
      nudge: { target: 'unwrapControls', text: 'ההיקף הוא 30 ס״מ. אפשר להגיע לקצה עם End בידית, ואז Enter לבדיקה, או לפרוס בכפתורים.' }, setup: unwrapScene
    },
    {
      mode: 'quiz', tA: 'מעטפת — בלי הבסיסים',
      sub: 'למנסרה משולשת ישרה צלעות בסיס ' + m('7, 8, 9') + ' ס״מ וגובה מנסרה ' + m('5') + ' ס״מ. מה שטח המעטפת בלבד?',
      tip: 'לא צריך לדעת את שטח המשולש כדי לחשב את המעטפת. שלושת רוחבי המלבנים מצטרפים להיקף הבסיס.',
      btn: 'המשך ←', win: 'בדיוק. שטח המעטפת הוא היקף הבסיס כפול גובה המנסרה הישרה.', wrongSay: 'המעטפת מכילה שלושה מלבנים. אין לחצות את סכום שטחיהם או לספור רק מלבן אחד.',
      opts: [
        { t: m('60') + ' סמ״ר', f: 'חצית את סכום המלבנים: ' + m('24 × 5 ÷ 2 = 60') + '. חצייה נדרשת בשטח משולש, לא במעטפת המלבנית.' },
        { t: m('35') + ' סמ״ר', f: 'ספרת רק פאת צד אחת: ' + m('7 × 5 = 35') + '. חסרות הפאות ' + m('8 × 5 = 40') + ' ו־' + m('9 × 5 = 45') + '.' },
        { t: m('240') + ' סמ״ר', f: 'ספרת את כל פאות הצד פעמיים: ' + m('2 × 24 × 5 = 240') + '. כל אחד משלושת המלבנים מופיע פעם אחת.' },
        { t: m('120') + ' סמ״ר', c: true, f: 'נכון: ' + m('P = 7 + 8 + 9 = 24') + ' ס״מ, ולכן ' + m('L = 24 × 5 = 120') + ' סמ״ר, בלי הבסיסים.' }
      ],
      hints: ['חבר את שלוש צלעות הבסיס, לא את שטחי הבסיסים.', 'שלושת המלבנים יחד הם ' + m('35 + 40 + 45') + ' סמ״ר, או ' + m('24 × 5') + '.']
    },
    {
      mode: 'scene', tA: 'תקציב שטח — כמה גבוה הגוף?',
      sub: 'גרור את הידית שבקצה מקצוע הצד, או שנה גובה בכפתורים ובחיצים. Enter או Space, או כפתור הבדיקה, בודקים את היעד.',
      tip: 'המנסרה ישרה וסגורה. בסיסיה חופפים ושווי־שוקיים: 13, 13, 10 ס״מ, וגובה המשולש לצלע 10 הוא 12 ס״מ. מצא גובה מנסרה שנותן שטח פנים 300 סמ״ר; שני הבסיסים אינם משתנים.',
      aspect: [W,H], alt: 'מודל מנסרה משולשת ישרה עם בסיסים בעלי צלעות 13, 13, 10 וגובה משולש 12. הזזת הבסיס האחורי משנה את גובה המנסרה בין 2 ל־6. רצועת תקציב מחברת שני שטחי בסיס 60 ושטח מעטפת משתנה מול יעד 300.',
      cue: 'כלול שני בסיסים וכוון לשטח פנים 300', cueDone: 'הגובה מתאים לתקציב שטח הפנים', btn: 'המשך ←',
      nudge: { target: 'surfaceControls', text: 'הפחת 120 עבור שני הבסיסים מהיעד 300. המעטפת שנותרה היא היקף 36 כפול גובה המנסרה.' }, setup: surfaceBudgetScene
    },
    {
      mode: 'quiz', tA: 'שטח פנים של גוף סגור',
      sub: 'מנסרה ישרה וסגורה. בסיסיה משולשים ישרי־זווית חופפים עם ניצבים ' + m('9, 12') + ' והיתר ' + m('15') + ' ס״מ; גובה המנסרה ' + m('8') + ' ס״מ. מה שטח הפנים הכולל?',
      tip: 'הניצבים מאונכים, ולכן הם בסיס וגובה מתאימים לחישוב שטח המשולש. למעטפת השתמש בכל שלוש הצלעות ובגובה המנסרה.',
      btn: 'המשך ←', win: 'נכון. המעטפת היא 288 ושני הבסיסים יחד 108 סמ״ר, ולכן שטח הפנים 396 סמ״ר.', wrongSay: 'שטח פנים כולל גם את המעטפת וגם שני בסיסים משולשים. בדוק כמה בסיסים ספרת.',
      opts: [
        { t: m('396') + ' סמ״ר', c: true, f: 'נכון: ' + m('B = 9 × 12 ÷ 2 = 54') + ', ' + m('L = (9 + 12 + 15) × 8 = 288') + ', ולכן ' + m('A = 288 + 2 × 54 = 396') + ' סמ״ר.' },
        { t: m('288') + ' סמ״ר', f: 'זהו ' + m('36 × 8 = 288') + ', שטח המעטפת בלבד. חסרים שני משולשים ששטח כל אחד 54 סמ״ר.' },
        { t: m('342') + ' סמ״ר', f: 'הוספת בסיס אחד בלבד: ' + m('288 + 54 = 342') + '. הגוף סגור, ויש שני בסיסים.' },
        { t: m('504') + ' סמ״ר', f: 'לא חילקת את מכפלת הניצבים בשתיים: ' + m('288 + 2 × 108 = 504') + '. כל בסיס משולש הוא 54, לא 108 סמ״ר.' }
      ],
      hints: ['שטח בסיס אחד הוא מחצית מכפלת שני הניצבים המאונכים.', 'היקף הבסיס ' + m('36') + ' ס״מ. חשב ' + m('36 × 8 + 2 × 54') + '.']
    },
    {
      mode: 'quiz', tA: 'מחלצים גובה מתוך שטח פנים',
      sub: 'מנסרה ישרה וסגורה: בסיס ישר־זווית עם ניצבים ' + m('8, 15') + ' ויתר ' + m('17') + ' ס״מ. שטח הפנים הכולל ' + m('360') + ' סמ״ר. מה גובה המנסרה?',
      tip: 'קודם הסר מהשטח הכולל את שני הבסיסים. רק השטח שנשאר הוא היקף הבסיס כפול גובה המנסרה.',
      btn: 'לסיכום ←', win: 'מצוין. חילצת גובה משטח פנים, אחרי שהפחתת שני בסיסים.', wrongSay: 'השטח 360 אינו רק מעטפת. הפחת פעמיים את שטח המשולש לפני החלוקה בהיקף.',
      opts: [
        { t: m('9') + ' ס״מ', f: 'חילקת את כל שטח הפנים בהיקף: ' + m('360 ÷ 40 = 9') + '. קודם צריך להפחית שני בסיסים, יחד 120 סמ״ר.' },
        { t: m('7.5') + ' ס״מ', f: 'הפחתת רק בסיס אחד: ' + m('(360 − 60) ÷ 40 = 7.5') + '. יש להפחית שני בסיסים.' },
        { t: m('6') + ' ס״מ', c: true, f: 'נכון: ' + m('B = 8 × 15 ÷ 2 = 60') + ', ' + m('P = 8 + 15 + 17 = 40') + '. לכן ' + m('H = (360 − 2 × 60) ÷ 40 = 6') + ' ס״מ. בדיקה: ' + m('120 + 40 × 6 = 360') + '.' },
        { t: m('3') + ' ס״מ', f: 'כפלת גם את ההיקף בשתיים: ' + m('(360 − 120) ÷ 80 = 3') + '. רק שני הבסיסים נספרים פעמיים; המעטפת היא היקף אחד כפול הגובה.' }
      ],
      hints: ['כל בסיס הוא ' + m('60') + ' סמ״ר, ולכן שני הבסיסים יחד ' + m('120') + ' סמ״ר.', 'פתור ' + m('360 = 120 + 40 × H') + ': הפחת 120, ואז חלק ב־40.']
    },
    {
      mode: 'finish', tA: 'כל חמש הפאות בחשבון',
      sub: 'התאמת פריסה, מעטפת בלבד, שטח פנים כולל ומציאת גובה מתוך שטח פנים.',
      tip: 'כל הכבוד. במנסרה משולשת ישרה וסגורה, שלושת מלבני הצד נותנים מעטפת, ושני המשולשים משלימים את שטח הפנים.',
      cue: 'אפשר לשחק שוב ולהסביר את הפריסה', btn: 'שחק שוב ↻',
      finalLead: 'למנסרה משולשת ישרה וסגורה; b בסיס משולש ו־h גובה מאונך אליו, H גובה המנסרה:',
      formula: m('B = b × h ÷ 2') + ' · ' + m('P = a + b + c') + ' · ' + m('L = P × H') + ' · ' + m('A = 2B + L')
    }
  ];

  window.NoamGame.boot({
    slug: 'triangular-prism-surface-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'סכימת שני בסיסים ושלוש פאות צד', math: 'A = 2 × 12 + 64 = 88' },
      { step: 4, name: 'חישוב מעטפת באמצעות היקף', math: 'L = (7 + 8 + 9) × 5 = 120' },
      { step: 6, name: 'חישוב שטח פנים כולל', math: 'A = 288 + 2 × 54 = 396' },
      { step: 7, name: 'מציאת גובה משטח פנים', math: 'H = (360 − 120) ÷ 40 = 6' }
    ]
  });
}());
