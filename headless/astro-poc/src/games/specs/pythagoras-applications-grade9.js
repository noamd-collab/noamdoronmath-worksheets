/** נושא 25: פיתגורס — שימושים; דף לימוד: /pythagoras-applications-grade-9. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 350, GOOD = '#16713d', WARM = '#b45309';

  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function label(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 18) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function heb(x, y, value, size) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="700" font-size="'
      + (size || 15) + '" fill="' + PAL.ink + '">' + value + '</text>';
  }
  function segment(id, x1, y1, x2, y2, colour, dash) {
    return '<line id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2
      + '" stroke="' + colour + '" stroke-width="4" stroke-linecap="round"' + (dash ? ' stroke-dasharray="7 5"' : '') + '/>';
  }
  function attrs(el, values) {
    Object.keys(values).forEach(function (key) { el.setAttribute(key, String(values[key])); });
  }
  function handleMarkup(id, min, max, title) {
    return '<style>#' + id + ':focus-visible{outline:none}#' + id + ':focus-visible .focusRing{stroke:#b45309;stroke-width:5;fill:#fff7ed}'
      + '#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + title + '" aria-valuemin="' + min + '" aria-valuemax="' + max
      + '" aria-valuenow="' + min + '" aria-valuetext="מוכן להזזה" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="focusRing" r="17" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/>'
      + '<circle r="5" fill="#fff"/></g>';
  }

  /** Only the input plumbing is shared. Every scene has its own scaled geometric model. */
  function controls(ctx, cfg) {
    var value = cfg.start, completed = false;
    var slider = ctx.el(cfg.id);
    // A group exposes the interactive child instead of treating the SVG as one opaque image.
    ctx.svg.setAttribute('role', 'group');
    var box = ctx.extra('<div class="sceneStrip" style="gap:10px;padding:12px;flex-wrap:wrap">'
      + '<b>' + cfg.title + '</b><div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" id="modelMinus" aria-label="' + cfg.minus + '" style="min-width:48px;min-height:48px">−</button>'
      + '<bdi id="modelValue" class="var math" aria-live="polite" style="min-width:44px"></bdi>'
      + '<button type="button" id="modelPlus" aria-label="' + cfg.plus + '" style="min-width:48px;min-height:48px">+</button>'
      + '</div></div><div style="font-size:14px;width:100%">גררו את הידית, השתמשו בכפתורי − ו־+, או מקדו אותה עם Tab. חץ ימינה או למעלה מגדיל; חץ שמאלה או למטה מקטין. Enter או מקש הרווח בודקים, וכך גם כפתור הבדיקה.</div></div>');
    var output = box.querySelector('#modelValue');
    var minus = box.querySelector('#modelMinus'), plus = box.querySelector('#modelPlus');
    function render() {
      var pt = cfg.point(value);
      attrs(slider, { transform: 'translate(' + pt.x + ' ' + pt.y + ')', 'aria-valuenow': value, 'aria-valuetext': cfg.valueText(value) });
      output.textContent = String(value);
      minus.disabled = completed || value === cfg.min;
      plus.disabled = completed || value === cfg.max;
      cfg.render(value);
      ctx.caption(cfg.caption(value));
      ctx.note(cfg.prompt(value));
    }
    function change(nextValue) {
      if (completed) return;
      value = clamp(Math.round(nextValue), cfg.min, cfg.max);
      render();
    }
    function check() {
      if (completed) return;
      if (value !== cfg.target) {
        ctx.note(cfg.retry(value));
        ctx.sfx('error');
        return;
      }
      completed = true;
      minus.disabled = true; plus.disabled = true;
      slider.setAttribute('aria-valuetext', cfg.valueText(value) + '; המודל נבדק ונכון');
      ctx.note(cfg.success, 'good');
      // Unlock synchronously: effects are decorative, never a prerequisite.
      ctx.solved();
      ctx.sfx('correct'); ctx.burst(12);
      ctx.say(cfg.win, { mood: 'happy', attn: true });
    }
    minus.addEventListener('click', function () { change(value - 1); });
    plus.addEventListener('click', function () { change(value + 1); });
    var checkButton = ctx.button(cfg.checkLabel, check, { id: 'modelCheck', target: 'modelCheck' });
    checkButton.style.minHeight = '48px'; checkButton.style.minWidth = '160px';
    checkButton.setAttribute('aria-label', cfg.checkLabel);
    ctx.register('modelControls', box);
    slider.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); change(value + delta); }
      else if (event.key === 'Home') { event.preventDefault(); change(cfg.min); }
      else if (event.key === 'End') { event.preventDefault(); change(cfg.max); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); check(); }
    });
    ctx.drag(slider, { move: function (x, y) { change(cfg.project(x, y)); }, end: function () {
      if (!completed) ctx.note('המיקום עודכן. בדקו את המודל באמצעות כפתור הבדיקה, Enter או מקש הרווח.');
    } });
    render();
  }

  function courtyardScene(ctx) {
    var x0 = 80, y0 = 185, scale = 19, top = 90, far = 308;
    ctx.draw(heb(201, 34, 'חצר מלבנית: קיצור דרך בין פינות')
      + '<rect x="80" y="90" width="228" height="95" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<path id="courtTriangle" fill="' + PAL.main + '" fill-opacity=".13"/>'
      + segment('courtDiagonal', x0, y0, 194, top, PAL.main)
      + '<path d="M80 105 H95 V90" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<circle cx="80" cy="185" r="5" fill="' + PAL.ink + '"/><circle cx="308" cy="90" r="6" fill="' + GOOD + '"/>'
      + label(44, 144, '5') + label(194, 221, '12')
      + heb(201, 263, 'הידית חייבת להגיע לפינה הנגדית')
      + heb(201, 296, 'כל האורכים במטרים; הזוויות ישרות כי זו חצר מלבנית', 12)
      + handleMarkup('courtHandle', 1, 12, 'קצה קיצור הדרך על הצלע העליונה של החצר'));
    controls(ctx, {
      id: 'courtHandle', min: 1, max: 12, start: 6, target: 12,
      title: 'המרחק האופקי אל קצה הקטע, במטרים', minus: 'הזז את הקצה מטר שמאלה', plus: 'הזז את הקצה מטר ימינה',
      point: function (n) { return { x: x0 + scale * n, y: top }; },
      project: function (x) { return (x - x0) / scale; },
      valueText: function (n) { return 'מרחק אופקי ' + n + ' מטרים; היעד בפינה במרחק 12 מטרים'; },
      render: function (n) {
        var x = x0 + scale * n;
        attrs(ctx.el('courtDiagonal'), { x2: x, y2: top, stroke: x === far ? GOOD : PAL.main });
        attrs(ctx.el('courtTriangle'), { d: 'M80 185 L80 90 L' + x + ' 90 Z' });
      },
      caption: function (n) { return m('d² = 5² + ' + n + '²') + ' · ' + m('d ≈ ' + Math.sqrt(25 + n * n).toFixed(1)); },
      prompt: function (n) { return n === 12 ? 'הקטע מגיע לפינה הנגדית. בדקו: צלעות המלבן סמוכות ומאונכות, ולכן הן הניצבים והאלכסון הוא היתר.'
        : 'זה עדיין אינו אלכסון החצר: הקצה נמצא על הצלע, אך לא בפינה הנגדית. השלימו את המרחק האופקי ל־12 מטרים.'; },
      retry: function () { return 'כדי לקצר את הדרך בין הפינות יש לחבר פינות נגדיות. הזיזו את הקצה לפינה המסומנת, ורק אז בדקו.'; },
      checkLabel: 'בדוק את האלכסון והמשולש',
      success: 'נבנה המשולש הנכון: הצלעות הסמוכות של המלבן הן ניצבים באורכים 5 ו־12, ולכן ' + m('d² = 25 + 144 = 169') + '. אורך האלכסון הוא 13 מטרים, ולא 17 מטרים כמו הדרך לאורך שתי הצלעות.',
      win: 'המלבן סיפק זווית ישרה. האלכסון הוא קיצור הדרך והיתר של המשולש.'
    });
  }

  function ladderScene(ctx) {
    var wall = 80, floor = 282, scale = 22;
    ctx.draw(heb(201, 32, 'סולם ישר באורך קבוע: 10 מטרים')
      + '<rect x="52" y="50" width="28" height="232" fill="' + PAL.soft + '"/>'
      + segment('wall', wall, 50, wall, floor, PAL.ink)
      + segment('ground', 50, floor, 330, floor, PAL.ink)
      + '<rect x="53" y="96" width="27" height="20" fill="#fef3c7" stroke="' + WARM + '" stroke-width="2"/>'
      + '<line x1="80" y1="106" x2="330" y2="106" stroke="' + WARM + '" stroke-width="2" stroke-dasharray="5 5"/>'
      + label(349, 112, '8', 16, WARM)
      + '<path d="M80 266 H96 V282" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<path id="ladderTriangle" fill="' + PAL.main + '" fill-opacity=".1"/>'
      + segment('ladder', 80, 72, 146, floor, PAL.main)
      + '<circle id="ladderTop" cx="80" cy="72" r="6" fill="' + PAL.main + '"/>'
      + '<text id="ladderHeight" x="31" y="174" text-anchor="middle" direction="ltr" font-size="16" fill="' + PAL.ink + '"></text>'
      + '<text id="ladderBase" x="170" y="317" text-anchor="middle" direction="ltr" font-size="18" fill="' + PAL.ink + '"></text>'
      + label(226, 203, 'L = 10', 16)
      + handleMarkup('ladderHandle', 2, 8, 'רגל הסולם על הקרקע; מרחק מהקיר במטרים'));
    controls(ctx, {
      id: 'ladderHandle', min: 2, max: 8, start: 3, target: 6,
      title: 'מרחק רגל הסולם מהקיר, במטרים', minus: 'קרב את רגל הסולם מטר אל הקיר', plus: 'הרחק את רגל הסולם מטר מהקיר',
      point: function (n) { return { x: wall + n * scale, y: floor }; },
      project: function (x) { return (x - wall) / scale; },
      valueText: function (n) { return 'מרחק מהקיר ' + n + ' מטרים; גובה ראש הסולם בקירוב ' + Math.sqrt(100 - n * n).toFixed(1) + ' מטרים'; },
      render: function (n) {
        var x = wall + scale * n, height = Math.sqrt(100 - n * n), y = floor - scale * height;
        attrs(ctx.el('ladder'), { x1: wall, y1: y, x2: x, y2: floor, stroke: n === 6 ? GOOD : PAL.main });
        attrs(ctx.el('ladderTop'), { cy: y });
        attrs(ctx.el('ladderTriangle'), { d: 'M80 282 L80 ' + y + ' L' + x + ' 282 Z' });
        ctx.el('ladderHeight').textContent = '≈' + height.toFixed(1);
        ctx.el('ladderBase').textContent = 'd = ' + n;
      },
      caption: function (n) { return m('h² = 10² − ' + n + '²') + ' · ' + m('h ≈ ' + Math.sqrt(100 - n * n).toFixed(1)); },
      prompt: function (n) { return n === 6 ? 'ראש הסולם הגיע לגובה החלון: 8 מטרים. בדקו את המיקום. הקיר אנכי ומאונך לקרקע האופקית, והסולם הוא היתר.'
        : 'הקיר מאונך לקרקע, לכן יש משולש ישר־זווית. הסולם נשאר באורך 10 מטרים; הזיזו את רגלו עד שראשו בגובה החלון, 8 מטרים.'; },
      retry: function (n) { return n < 6 ? 'ראש הסולם גבוה מהחלון. הרחיקו את הרגל מהקיר: כשהיתר קבוע, הגדלת הניצב האופקי מקטינה את הגובה.'
        : 'ראש הסולם נמוך מהחלון. קרבו את הרגל אל הקיר כדי להגדיל את הגובה.'; },
      checkLabel: 'בדוק הגעה לגובה החלון',
      success: 'הסולם באורך 10 מטרים הוא היתר, והגובה 8 מטרים הוא ניצב. לכן ' + m('d² = 10² − 8² = 100 − 64 = 36') + ', ומרחק הרגל מהקיר הוא 6 מטרים. זה מודל מתמטי, לא הוראת בטיחות להצבת סולם.',
      win: 'שמרת על אורך הסולם ומצאת את הניצב החסר באמצעות חיסור ריבועים.'
    });
  }

  function cableScene(ctx) {
    var left = 80, right = 272, floor = 296, scale = 16, topA = 72, topB = 216;
    ctx.draw(heb(201, 31, 'כבל ישר ומתוח בין ראשי שני עמודים')
      + segment('cableGround', 46, floor, 332, floor, PAL.ink)
      + segment('tallPole', left, topA, left, floor, PAL.ink)
      + segment('shortPole', right, topB, right, floor, PAL.ink)
      + segment('cable', left, topA, right, topB, PAL.main)
      + '<path id="cableTriangle" fill="' + PAL.main + '" fill-opacity=".12"/>'
      + segment('helperLine', left, 264, right, topB, WARM, true)
      + segment('heightDifference', left, topA, left, 264, GOOD)
      + '<path id="helperAngle" d="M80 201 H95 V216" fill="none" stroke="' + GOOD + '" stroke-width="2" display="none"/>'
      + label(45, 171, '14') + label(307, 263, '5') + label(176, 329, '12')
      + label(103, 63, 'A', 16) + label(297, 210, 'B', 16)
      + '<text id="helperLabel" x="53" y="264" direction="ltr" text-anchor="middle" font-size="17" fill="' + WARM + '">D</text>'
      + '<circle cx="272" cy="216" r="6" fill="' + PAL.main + '"/>'
      + handleMarkup('cableHandle', 0, 14, 'גובה נקודת העזר D על העמוד הגבוה במטרים'));
    controls(ctx, {
      id: 'cableHandle', min: 0, max: 14, start: 2, target: 5,
      title: 'גובה נקודת העזר על העמוד הגבוה, במטרים', minus: 'הנמך את נקודת העזר מטר אחד', plus: 'הגבה את נקודת העזר מטר אחד',
      point: function (n) { return { x: left, y: floor - scale * n }; },
      project: function (x, y) { return (floor - y) / scale; },
      valueText: function (n) { return 'גובה נקודת העזר ' + n + ' מטרים; ראש העמוד הנמוך בגובה 5 מטרים'; },
      render: function (n) {
        var y = floor - scale * n, horizontal = n === 5;
        attrs(ctx.el('helperLine'), { y1: y, stroke: horizontal ? GOOD : WARM });
        attrs(ctx.el('heightDifference'), { y2: y });
        attrs(ctx.el('helperLabel'), { y: y + 6 });
        attrs(ctx.el('helperAngle'), { display: horizontal ? 'inline' : 'none' });
        attrs(ctx.el('cableTriangle'), { d: horizontal ? 'M80 72 L80 216 L272 216 Z' : '' });
      },
      caption: function (n) { return n === 5 ? m('14 − 5 = 9') + ' · ' + m('c² = 9² + 12² = 225') : 'קו העזר חייב להיות אופקי כדי ליצור ניצב מאונך לעמוד.'; },
      prompt: function (n) { return n === 5 ? 'קו העזר אופקי. העמודים אנכיים ועל אותה קרקע אופקית, לכן הזווית בנקודת העזר ישרה. בדקו את המשולש שנחשף.'
        : 'העמודים בגבהים 14 ו־5 מטרים, על אותה קרקע אופקית ובמרחק אופקי 12 מטרים. התאימו את נקודת העזר לגובה ראש העמוד הנמוך; קו אלכסוני אינו יוצר כאן זווית ישרה.'; },
      retry: function () { return 'קו העזר עדיין אינו אופקי: שתי נקודות הקצה אינן באותו גובה. מקמו את נקודת העזר בגובה 5 מטרים; רק אז היא מאונכת לעמוד האנכי.'; },
      checkLabel: 'בדוק את קו העזר והמשולש',
      success: 'המשולש הסמוי נבנה: קו העזר אופקי ואורכו 12 מטרים. הניצב האנכי הוא הפרש הגבהים, ' + m('14 − 5 = 9') + ', לא 14 ולא 19. הכבל הישר הוא היתר: ' + m('c = √(9² + 12²) = √225 = 15') + ' מטרים.',
      win: 'חשפת משולש ישר־זווית בעזרת קו עזר. בגבהים שונים משתמשים בהפרש הגבהים.'
    });
  }

  var steps = [
    {
      mode: 'intro', tA: 'פיתגורס — שימושים במציאות עם אליהו',
      sub: 'מזהים משולש ישר־זווית בתוך חצר, סולם וכבל בין עמודים.',
      tip: 'שלום, אני אליהו. לפני שמחשבים, בונים מודל: מאיפה באה הזווית הישרה, ומהם הניצבים והיתר?',
      emoji: '📐', eq: m('a² + b² = c²'),
      note: 'משפט פיתגורס תקף במשולש ישר־זווית, כאשר ' + m('c') + ' הוא היתר. נשתמש באורכים באותן יחידות ונבחר את השורש החיובי, כי אורך הוא חיובי.',
      cue: 'מתחילים בהקשר, לא בניחוש לפי השרטוט', btn: 'בואו נתחיל ←'
    },
    {
      mode: 'scene', tA: 'אלכסון בחצר מלבנית',
      sub: 'חברו פינות נגדיות. גררו את הידית או השתמשו בכפתורים ובחיצים; Enter, מקש הרווח או כפתור הבדיקה מאשרים.',
      tip: 'החצר היא מלבן באורך 12 וברוחב 5 מטרים. צלעות סמוכות מאונכות, והאלכסון הוא היתר של המשולש שבתוכה.',
      aspect: [W, H], alt: 'חצר מלבנית באורכים 12 ו־5 מטרים. קטע יוצא מפינה תחתונה אל ידית על הצלע העליונה. הזזת הידית לפינה הנגדית בונה אלכסון ומשולש ישר־זווית.',
      cue: 'בנו אלכסון מלא ואז בדקו', cueDone: 'האלכסון והניצבים זוהו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'modelControls', text: 'הזיזו את קצה הקטע אל הפינה הנגדית, בגרירה, בכפתורים או בחיצים, ואז בדקו.' },
      setup: courtyardScene
    },
    {
      mode: 'quiz', tA: 'קיצור דרך במגרש מלבני',
      sub: 'מגרש הוא מלבן שצלעותיו 8 ו־15 מטרים. מהו אורך קטע ישר המחבר פינות נגדיות?',
      tip: 'צלעות סמוכות של מלבן מאונכות. קיצור הדרך הוא האלכסון: היתר במשולש שניצביו 8 ו־15.',
      btn: 'המשך ←', win: 'נכון. האלכסון הוא 17 מטרים, קצר מהדרך לאורך שתי הצלעות.',
      wrongSay: 'זהה את האלכסון כיתר. מחברים את ריבועי הצלעות, ואז מוציאים שורש חיובי.',
      opts: [
        { t: m('23') + ' מטרים', f: 'זהו סכום הצלעות: ' + m('8 + 15 = 23') + '. הוא מתאר דרך לאורך שני גבולות המגרש, לא את האלכסון הישר.' },
        { t: m('17') + ' מטרים', c: true, f: 'המלבן מבטיח זווית ישרה בין הצלעות, לכן ' + m('d² = 8² + 15² = 64 + 225 = 289') + '. השורש החיובי הוא ' + m('d = 17') + ' מטרים.' },
        { t: m('289') + ' מטרים', f: 'המספר 289 הוא ריבוע האורך, ביחידות של מטרים רבועים. כדי לקבל אורך במטרים צריך ' + m('√289 = 17') + '.' },
        { t: m('√161') + ' מטרים', f: 'חיסרת ריבועים: ' + m('225 − 64 = 161') + '. כאן מחפשים יתר משני ניצבים, ולכן מחברים: ' + m('225 + 64 = 289') + '.' }
      ],
      hints: ['שרטטו את האלכסון בתוך המלבן: שתי הצלעות הסמוכות הן הניצבים.', 'חשבו ' + m('8² + 15²') + ', ואז הוציאו שורש חיובי מהסכום.']
    },
    {
      mode: 'scene', tA: 'סולם באורך קבוע',
      sub: 'הביאו את ראש הסולם לגובה החלון. גררו את הרגל, השתמשו בכפתורים או בחיצים; בדקו עם Enter, מקש הרווח או הכפתור.',
      tip: 'הקיר אנכי והקרקע אופקית ומאונכת לו. הסולם ישר ואורכו 10 מטרים; החלון בגובה 8 מטרים. שינוי הבסיס משנה את הגובה, לא את אורך הסולם.',
      aspect: [W, H], alt: 'סולם באורך קבוע 10 מטרים נשען על קיר אנכי המאונך לקרקע. רגלו ניתנת להזזה אופקית; ראשו משנה גובה בהתאם לפיתגורס. קו חלון מסומן בגובה 8 מטרים.',
      cue: 'התאימו את המרחק מהקיר ובדקו', cueDone: 'הגובה והמרחק מתאימים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'modelControls', text: 'כשהרגל מתרחקת מהקיר, הראש יורד. הזיזו בגרירה, בכפתורים או בחיצים, ואשרו את ההגעה לחלון.' },
      setup: ladderScene
    },
    {
      mode: 'quiz', tA: 'גובה ראש הסולם',
      sub: 'סולם ישר באורך 13 מטרים נשען על קיר אנכי המאונך לקרקע האופקית. רגל הסולם במרחק 5 מטרים מהקיר. מהו גובה ראשו?',
      tip: 'הסולם הוא היתר, לא הגובה. הניצב החסר מתקבל מהפרש ריבוע היתר וריבוע המרחק האופקי.',
      btn: 'המשך ←', win: 'נכון. הגובה הוא 12 מטרים; יחד עם המרחק 5 והסולם 13 מתקבל משולש ישר־זווית.',
      wrongSay: 'היתר כבר ידוע. חסרו את ריבוע הניצב הידוע מריבוע היתר, ורק אז הוציאו שורש.',
      opts: [
        { t: m('8') + ' מטרים', f: 'חיסרת את האורכים עצמם: ' + m('13 − 5 = 8') + '. במשולש ישר־זווית הקשר הוא בין ריבועי האורכים.' },
        { t: m('√194') + ' מטרים', f: 'חיברת ' + m('13² + 5² = 194') + ', כאילו שני הנתונים הם ניצבים. הסולם באורך 13 הוא היתר ולכן צריך חיסור.' },
        { t: m('12') + ' מטרים', c: true, f: 'הקיר מאונך לקרקע והסולם הוא היתר, לכן ' + m('h² = 13² − 5² = 169 − 25 = 144') + '. הגובה החיובי הוא ' + m('h = 12') + ' מטרים.' },
        { t: m('144') + ' מטרים', f: 'זהו ריבוע הגובה, לא הגובה עצמו: ' + m('h² = 144') + '. יש להוציא שורש חיובי כדי לקבל ' + m('h = 12') + ' מטרים.' }
      ],
      hints: ['הצלע שמול הזווית הישרה היא הסולם באורך 13 מטרים.', 'כתבו ' + m('h² + 5² = 13²') + ' ובודדו את ריבוע הגובה.']
    },
    {
      mode: 'scene', tA: 'משולש סמוי בין עמודים',
      sub: 'בנו קו עזר אופקי. גררו את נקודת העזר, השתמשו בכפתורים או בחיצים; Enter, מקש הרווח או כפתור הבדיקה מאשרים.',
      tip: 'שני העמודים אנכיים, על אותה קרקע אופקית. הכבל ישר ומתוח. כדי לחשב את אורכו נחבר את ראש העמוד הנמוך בקו אופקי אל העמוד הגבוה.',
      aspect: [W, H], alt: 'עמודים אנכיים בגבהים 14 ו־5 מטרים, המרחק האופקי ביניהם 12 מטרים. כבל ישר בין ראשיהם. נקודת עזר על העמוד הגבוה נעה אנכית; בגובה 5 נחשף משולש ישר־זווית עם ניצבים 9 ו־12.',
      cue: 'יישרו את קו העזר לגובה ראש העמוד הנמוך', cueDone: 'המשולש הסמוי נחשף. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'modelControls', text: 'הזיזו את נקודת העזר לגובה 5 בגרירה, בכפתורים או בחיצים, ואשרו קו עזר אופקי.' },
      setup: cableScene
    },
    {
      mode: 'quiz', tA: 'כמה כבל צריך?',
      sub: 'שני עמודים אנכיים על אותה קרקע אופקית הם בגבהים 11 ו־6 מטרים, ובמרחק אופקי 12 מטרים זה מזה. מהו אורך כבל ישר ומתוח בין ראשיהם?',
      tip: 'הניצב האנכי הוא הפרש הגבהים, לא גובה אחד ולא סכומם. קו עזר אופקי יוצר את המשולש הישר־זווית.',
      btn: 'המשך ←', win: 'נכון. הפרש הגבהים הוא 5 מטרים, ולכן אורך הכבל הוא 13 מטרים.',
      wrongSay: 'הכבל מתחיל בראש העמוד הנמוך, לא בקרקע. מצאו קודם את הפרש הגבהים.',
      opts: [
        { t: m('13') + ' מטרים', c: true, f: 'העמודים אנכיים והקרקע משותפת ואופקית, לכן קו עזר אופקי נותן ניצבים ' + m('11 − 6 = 5') + ' ו־12. הכבל הוא היתר: ' + m('c² = 5² + 12² = 25 + 144 = 169') + ', ולכן ' + m('c = 13') + ' מטרים.' },
        { t: m('√265') + ' מטרים', f: 'השתמשת בכל גובה העמוד הגבוה: ' + m('11² + 12² = 265') + '. ראש העמוד הנמוך בגובה 6, לכן הניצב האנכי הוא רק ' + m('11 − 6 = 5') + '.' },
        { t: m('√433') + ' מטרים', f: 'חיברת את הגבהים: ' + m('11 + 6 = 17') + ', ואז ' + m('17² + 12² = 433') + '. שני העמודים עולים מאותה קרקע; צריך הפרש גבהים, לא סכום.' },
        { t: m('17') + ' מטרים', f: 'זהו סכום הניצבים ' + m('5 + 12 = 17') + ', כלומר דרך בצורת שתי צלעות. הכבל הישר הוא יתר ולכן אורכו ' + m('√(25 + 144) = 13') + '.' }
      ],
      hints: ['העבירו קו אופקי מראש העמוד הנמוך אל הגבוה. כמה מהעמוד הגבוה נמצא מעל הקו?', 'הניצבים הם ' + m('11 − 6') + ' ו־' + m('12') + '. רבעו, חברו והוציאו שורש חיובי.']
    },
    {
      mode: 'quiz', tA: 'מתי אפשר לחשב את התומך?',
      sub: 'שני מוטות ישרים באורכים 6 ו־8 מטרים נפגשים בקצה משותף. תומך ישר מחבר את קצותיהם האחרים ויוצר איתם משולש לא מנוון. אין נתון על הזווית בין המוטות. מה אפשר לקבוע?',
      tip: 'הציור יכול להיראות כמו פינה ישרה, אבל משפט פיתגורס דורש נתון שמבטיח זווית ישרה.',
      btn: 'לסיכום ←', win: 'נכון. בלי מידע נוסף על הזווית אי אפשר לקבוע אורך יחיד לתומך.',
      wrongSay: 'לא קובעים זווית ישרה לפי מראה. שאלו אם הנתונים באמת מאפשרים להפעיל את משפט פיתגורס.',
      opts: [
        { t: m('10') + ' מטרים בהכרח', f: 'החישוב ' + m('√(6² + 8²) = 10') + ' תקף אם הזווית בין המוטות ישרה. הזווית לא נתונה כאן ולכן 10 אינו אורך הכרחי.' },
        { t: m('14') + ' מטרים בהכרח', f: 'הסכום ' + m('6 + 8 = 14') + ' אינו אורך התומך במשולש לא מנוון. לפי אי־שוויון המשולש, התומך קצר מסכום שתי הצלעות.' },
        { t: m('2') + ' מטרים בהכרח', f: 'ההפרש ' + m('8 − 6 = 2') + ' אינו אורך התומך במשולש לא מנוון. לפי אי־שוויון המשולש, התומך ארוך מהפרש שתי הצלעות.' },
        { t: 'אין מספיק מידע; אורך התומך תלוי בזווית בין המוטות', c: true, f: 'נכון. שתי צלעות לבדן אינן קובעות את הצלע השלישית. אם נוסיף שהזווית ביניהן ישרה, אז פיתגורס ייתן 10 מטרים; בלי הנתון הזה אין אורך יחיד.' }
      ],
      hints: ['איזה תנאי חייב להתקיים כדי שהמוטות יהיו הניצבים במשולש ישר־זווית?', 'האורכים 6 ו־8 ידועים, אך הזווית ביניהם לא. האם מותר להניח שהיא ישרה?']
    },
    {
      mode: 'finish', tA: 'מהמציאות למשולש ולחישוב',
      sub: 'אלכסון מלבן, סולם ומשולש סמוי — ובדיקת התנאים לפני שימוש במשפט.',
      tip: 'כל הכבוד! קודם מסבירים למה הזווית ישרה, אחר כך מזהים יתר וניצבים, ולבסוף מחשבים אורך חיובי באותן יחידות.',
      cue: 'חוזרים לדף הלימוד או משחקים שוב', btn: 'שחקו שוב ↻',
      finalLead: 'במשולש ישר־זווית, כאשר c הוא היתר ואורכי הצלעות חיוביים:',
      formula: m('c = √(a² + b²)') + ' · ' + m('a = √(c² − b²)') + ' · בין עמודים אנכיים על אותה קרקע אופקית: הניצב האנכי הוא הפרש הגבהים.'
    }
  ];

  window.NoamGame.boot({
    slug: 'pythagoras-applications-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב אלכסון מלבן מההקשר', math: '√(8² + 15²) = 17' },
      { step: 4, name: 'חישוב גובה בעזרת סולם', math: '√(13² − 5²) = 12' },
      { step: 6, name: 'בניית משולש סמוי מהפרש גבהים', math: '√((11 − 6)² + 12²) = 13' },
      { step: 7, name: 'בדיקת התנאי של זווית ישרה', math: 'θ = 90° ⇒ c = 10' }
    ]
  });
}());
