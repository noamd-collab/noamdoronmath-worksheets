/** נושא 33: מסלול חישוב ובקרת נתונים במשולש. דף לימוד: /triangle-calculations-grade-9 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 310;
  var GOOD = '#166534', BAD = '#b91c1c', WARM = '#f59e0b';

  function clamp(v, low, high) { return Math.max(low, Math.min(high, v)); }
  function txt(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function dynamicText(id, size, colour) {
    return '<text id="' + id + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" fill="' + (colour || PAL.ink) + '"></text>';
  }
  function writeText(ctx, id, x, y, value) {
    var node = ctx.el(id);
    node.setAttribute('x', x); node.setAttribute('y', y); node.textContent = value;
  }
  function handleMarkup(id, label, min, max, start) {
    return '<style>#' + id + ':focus-visible{outline:none}#' + id + ':focus-visible .dot{stroke:' + WARM + ';stroke-width:6}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min
      + '" aria-valuemax="' + max + '" aria-valuenow="' + start + '" aria-valuetext="' + label + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="dot" r="10" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function controlButton(ctx, id, label, callback, ghost) {
    var node = ctx.button(label, callback, { id: id, target: id, ghost: !!ghost });
    node.setAttribute('aria-label', label);
    node.style.minWidth = '44px'; node.style.minHeight = '44px';
    node.style.maxWidth = '100%'; node.style.whiteSpace = 'normal';
    node.addEventListener('focus', function () { node.style.outline = '3px solid ' + WARM; node.style.outlineOffset = '2px'; });
    node.addEventListener('blur', function () { node.style.outline = ''; node.style.outlineOffset = ''; });
    return node;
  }

  /** Shared input plumbing only: each scene owns its geometry and mathematical checks. */
  function wireSlider(ctx, cfg) {
    var value = cfg.start, locked = false;
    var handle = ctx.el(cfg.id), buttons = [];
    var liveBox = ctx.extra('<div class="sceneStrip" style="padding:10px;gap:8px"><b>' + cfg.label + '</b>'
      + '<bdi data-live-value dir="ltr" aria-live="polite" style="font-weight:700"></bdi>'
      + '<span style="font-size:13px">גררו את הידית, השתמשו בכפתורים, או בחרו אותה ב־Tab: חיצים משנים; Enter או Space בודקים. Home ו־End מגיעים לקצוות.</span></div>');
    var live = liveBox.querySelector('[data-live-value]');
    function refresh() {
      handle.setAttribute('aria-valuenow', String(value));
      handle.setAttribute('aria-valuetext', cfg.aria(value));
      live.textContent = cfg.display(value);
      cfg.render(value, handle);
    }
    function setValue(next) {
      if (locked) return;
      value = clamp(Math.round(next / cfg.step) * cfg.step, cfg.min, cfg.max);
      refresh();
    }
    function lock() {
      locked = true;
      handle.setAttribute('aria-disabled', 'true');
      buttons.forEach(function (node) { node.disabled = true; });
    }
    function confirm() {
      if (locked) return;
      if (cfg.check(value)) {
        lock(); ctx.sfx('correct'); ctx.solved();
        ctx.say(cfg.win, { mood: 'happy', attn: true });
      }
    }
    buttons.push(controlButton(ctx, cfg.id + '-minus', cfg.minus, function () { setValue(value - cfg.step); }, true));
    buttons.push(controlButton(ctx, cfg.id + '-plus', cfg.plus, function () { setValue(value + cfg.step); }, true));
    buttons.push(controlButton(ctx, cfg.id + '-check', cfg.checkLabel, confirm));
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: cfg.step, ArrowUp: cfg.step, ArrowLeft: -cfg.step, ArrowDown: -cfg.step }[event.key];
      if (delta) { event.preventDefault(); setValue(value + delta); }
      else if (event.key === 'Home') { event.preventDefault(); setValue(cfg.min); }
      else if (event.key === 'End') { event.preventDefault(); setValue(cfg.max); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); confirm(); }
    });
    ctx.drag(handle, {
      move: function (x, y) { setValue(cfg.fromPointer(x, y)); },
      end: function () { confirm(); }
    });
    ctx.register(cfg.id, handle);
    refresh();
    return { get: function () { return value; }, lock: lock };
  }

  function closureScene(ctx) {
    ctx.draw(txt(110, 34, 'AB = 5', 19) + txt(290, 34, 'AC = 7', 19)
      + dynamicText('closureData', 18)
      + '<polygon id="closureTriangle" points="" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + dynamicText('closureA') + txt(91, 266, 'B') + dynamicText('closureC')
      + handleMarkup('sideHandle', 'אורך BC בסנטימטרים; חיצים משנים באחד', 3, 12, 12));
    wireSlider(ctx, {
      id: 'sideHandle', label: 'סוגרים משולש בהיקף 20 ס״מ', min: 3, max: 12, step: 1, start: 12,
      minus: 'הקטן את BC בסנטימטר', plus: 'הגדל את BC בסנטימטר', checkLabel: 'בדוק סגירה והיקף',
      aria: function (c) { return 'BC באורך ' + c + ' סנטימטרים; ההיקף ' + (12 + c) + '; ' + (c < 12 ? 'משולש אפשרי' : 'שלוש נקודות על ישר, לא משולש'); },
      display: function (c) { return 'BC = ' + c + ' · P = ' + (12 + c); },
      fromPointer: function (x) { return (x - 105) / 20; },
      render: function (c, handle) {
        // Intersect circles of radii 5 and 7. This is drawing arithmetic, not a learner prerequisite.
        var u = (25 - 49 + c * c) / (2 * c);
        var height = Math.sqrt(Math.max(0, 25 - u * u));
        var ax = 105 + 20 * u, ay = 242 - 20 * height, cx = 105 + 20 * c;
        ctx.el('closureTriangle').setAttribute('points', ax + ',' + ay + ' 105,242 ' + cx + ',242');
        ctx.el('closureTriangle').setAttribute('stroke', c === 12 ? BAD : PAL.ink);
        writeText(ctx, 'closureA', ax, ay - 18, 'A');
        writeText(ctx, 'closureC', cx + 12, 266, 'C');
        writeText(ctx, 'closureData', 201, 75, 'BC = ' + c + ' · P = ' + (12 + c));
        handle.setAttribute('transform', 'translate(' + cx + ' 242)');
        ctx.caption('לצלעות חיוביות 5, 7 ו־c דרוש ' + m('2 < c < 12'));
        ctx.note(c === 12 ? 'כאן ' + m('5 + 7 = 12') + ': אין סגירה למשולש לא־מנוון. הקטן את הצלע וחפש גם היקף 20.'
          : 'המשולש אפשרי. עכשיו בדוק את ההיקף: ' + m('5 + 7 + ' + c + ' = ' + (12 + c)) + ' ס״מ.');
      },
      check: function (c) {
        if (c === 12) { ctx.sfx('error'); ctx.note('שוויון אינו מספיק: סכום שתי צלעות חייב להיות גדול מהשלישית ממש.'); return false; }
        if (c !== 8) { ctx.sfx('error'); ctx.note('הצלעות יוצרות משולש, אך ההיקף אינו 20. חשב ' + m('20 − 5 − 7') + '.'); return false; }
        ctx.note('מסלול מלא: ' + m('BC = 20 − 5 − 7 = 8') + ' ס״מ; ' + m('2 < 8 < 12') + ', לכן המשולש אפשרי.', 'good');
        return true;
      },
      win: 'מצוין. קודם חילצת את הצלע מההיקף, ואחר כך בדקת שהנתונים באמת סוגרים משולש.'
    });
  }

  function angleScene(ctx) {
    ctx.draw(txt(201, 28, '∠A = 50°', 20)
      + '<polygon id="angleTriangle" points="" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line x1="246" y1="255" x2="347" y2="255" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<path id="angleBArc" fill="none" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<path id="angleCArc" fill="none" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<path id="externalArc" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + txt(63, 281, 'B') + txt(246, 281, 'C') + txt(348, 281, 'E')
      + dynamicText('angleA') + dynamicText('angleBData', 15) + dynamicText('angleCData', 15) + dynamicText('externalData', 15)
      + handleMarkup('angleHandle', 'קודקוד A משנה את זווית B; זווית A נשארת 50 מעלות', 40, 80, 45));
    wireSlider(ctx, {
      id: 'angleHandle', label: 'שרשרת זוויות: מצא זווית C של 70 מעלות', min: 40, max: 80, step: 5, start: 45,
      minus: 'הקטן את זווית B בחמש מעלות', plus: 'הגדל את זווית B בחמש מעלות', checkLabel: 'בדוק את שרשרת הזוויות',
      aria: function (b) { return 'זווית B ' + b + ' מעלות; זווית C ' + (130 - b) + '; הזווית החיצונית ב־C ' + (50 + b) + ' מעלות'; },
      display: function (b) { return 'B = ' + b + '° · C = ' + (130 - b) + '°'; },
      fromPointer: function (x, y) { return Math.atan2(255 - y, x - 76) * 180 / Math.PI; },
      render: function (b, handle) {
        var c = 130 - b, br = b * Math.PI / 180, cr = c * Math.PI / 180;
        var tb = Math.tan(br), tc = Math.tan(cr);
        var localX = 170 * tc / (tb + tc), ax = 76 + localX, ay = 255 - localX * tb;
        ctx.el('angleTriangle').setAttribute('points', ax + ',' + ay + ' 76,255 246,255');
        handle.setAttribute('transform', 'translate(' + ax + ' ' + ay + ')');
        writeText(ctx, 'angleA', ax, ay - 18, 'A');
        writeText(ctx, 'angleBData', 100, 236, b + '°');
        writeText(ctx, 'angleCData', 223, 236, c + '°');
        writeText(ctx, 'externalData', 300, 212, (180 - c) + '°');
        ctx.el('angleBArc').setAttribute('d', 'M106 255 A30 30 0 0 0 ' + (76 + 30 * Math.cos(br)) + ' ' + (255 - 30 * Math.sin(br)));
        var cx = 246 - 30 * Math.cos(cr), cy = 255 - 30 * Math.sin(cr);
        ctx.el('angleCArc').setAttribute('d', 'M216 255 A30 30 0 0 1 ' + cx + ' ' + cy);
        ctx.el('externalArc').setAttribute('d', 'M' + cx + ' ' + cy + ' A30 30 0 0 1 276 255');
        ctx.caption(m('C = 180° − 50° − ' + b + '° = ' + c + '°'));
        ctx.note('B, C ו־E על ישר אחד, ו־C בין B ל־E. הזווית החיצונית ' + m('∠ACE = 180° − ' + c + '° = ' + (180 - c) + '°') + '. לא נתון שוויון צלעות.');
      },
      check: function (b) {
        if (b !== 60) { ctx.sfx('error'); ctx.note('דרוש ' + m('C = 70°') + '. החסר את שתי הזוויות הידועות מ־180 מעלות כדי למצוא את B.'); return false; }
        ctx.note('השרשרת הושלמה: ' + m('B = 60°') + ', ' + m('C = 70°') + ', והזווית החיצונית ' + m('∠ACE = 110° = 50° + 60°') + '.', 'good');
        return true;
      },
      win: 'יפה. קישרת בין סכום זוויות המשולש לזוויות צמודות על ישר, בלי להניח משולש שווה־שוקיים.'
    });
  }

  function heightAreaScene(ctx) {
    var heightVerified = false, finished = false, areaButtons = [], slider;
    ctx.draw(txt(201, 27, 'AB = 13 · BD = 5 · DC = 9', 18)
      + '<polygon id="heightTriangle" points="" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line id="heightLine" x1="131" y1="282" x2="131" y2="100" stroke="' + PAL.main + '" stroke-width="3" stroke-dasharray="7 5"/>'
      + '<path d="M131 268 L145 268 L145 282" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + txt(48, 303, 'B') + txt(131, 303, 'D') + txt(270, 303, 'C')
      + txt(96, 273, '5', 15) + txt(194, 273, '9', 15)
      + dynamicText('heightA') + dynamicText('heightLength', 16) + dynamicText('slantLength', 15)
      + handleMarkup('heightHandle', 'גובה AD בסנטימטרים; חיצים משנים באחד', 6, 14, 9));
    slider = wireSlider(ctx, {
      id: 'heightHandle', label: 'מחפשים גובה שמתאים לשוק AB באורך 13 ס״מ', min: 6, max: 14, step: 1, start: 9,
      minus: 'הקטן את הגובה בסנטימטר', plus: 'הגדל את הגובה בסנטימטר', checkLabel: 'בדוק גובה לפני חישוב השטח',
      aria: function (h) { return 'גובה AD ' + h + ' סנטימטרים; אורך AB במודל ' + Math.sqrt(25 + h * h).toFixed(2) + ' סנטימטרים'; },
      display: function (h) { return 'AD = ' + h + ' · AB ≈ ' + Math.sqrt(25 + h * h).toFixed(2); },
      fromPointer: function (x, y) { return (282 - y) / 14; },
      render: function (h, handle) {
        var ay = 282 - 14 * h;
        heightVerified = false;
        areaButtons.forEach(function (node) { node.disabled = true; });
        ctx.el('heightTriangle').setAttribute('points', '131,' + ay + ' 61,282 257,282');
        ctx.el('heightLine').setAttribute('y2', ay);
        handle.setAttribute('transform', 'translate(131 ' + ay + ')');
        writeText(ctx, 'heightA', 131, ay - 18, 'A');
        writeText(ctx, 'heightLength', 151, (ay + 282) / 2, 'h = ' + h);
        writeText(ctx, 'slantLength', 64, (ay + 282) / 2 - 8, 'AB ≈ ' + Math.sqrt(25 + h * h).toFixed(2));
        ctx.caption(m('h² + 5² = 13²'));
        ctx.note('D נמצאת על הקטע BC, ו־AD מאונך ל־BC. לכן ABD ישר־זווית ב־D, ו־AB הוא היתר. מצא h; אחר כך בחר חישוב בסיס ושטח.');
      },
      check: function (h) {
        if (h !== 12) { ctx.sfx('error'); ctx.note('הגובה אינו מתאים ל־AB הנתונה. חשב ' + m('h² = 13² − 5² = 144') + ', ואז קח שורש חיובי כי זה אורך.'); return false; }
        heightVerified = true;
        areaButtons.forEach(function (node) { node.disabled = false; });
        ctx.sfx('correct');
        ctx.note('הגובה אומת: ' + m('h = 12') + ' ס״מ. עכשיו צרף את שני חלקי הבסיס ובחר את חישוב השטח המלא.', 'good');
        return false; // Verifying the height alone deliberately does not unlock Next.
      },
      win: 'הגובה אומת.'
    });
    function chooseArea(kind) {
      if (finished || !heightVerified || slider.get() !== 12) return;
      if (kind !== 'full') {
        ctx.sfx('error');
        ctx.note(kind === 'partial' ? '5 הוא רק BD, לא כל BC. שטח המשולש ABC דורש את הבסיס כולו: ' + m('BC = 5 + 9 = 14') + '.'
          : 'זהו שטח המלבן בעל אותו בסיס וגובה. שטח המשולש הוא מחצית המכפלה.');
        return;
      }
      finished = true; slider.lock();
      areaButtons.forEach(function (node) { node.disabled = true; });
      ctx.caption(m('h = 12 · BC = 14 · S = 14 × 12 ÷ 2 = 84'));
      ctx.note('מסלול שלם: מפיתגורס ' + m('AD = 12') + ' ס״מ; חיבור קטעים ' + m('BC = 14') + ' ס״מ; שטח ' + m('S = 84') + ' סמ״ר.', 'good');
      ctx.sfx('correct'); ctx.solved();
      ctx.say('חיברת שלושה צעדים: גובה מתוך משולש ישר־זווית, בסיס שלם, ואז מחצית בסיס כפול גובה.', { mood: 'happy', attn: true });
    }
    areaButtons.push(controlButton(ctx, 'area-full', 'בסיס 14 ס״מ; שטח 84 סמ״ר', function () { chooseArea('full'); }));
    areaButtons.push(controlButton(ctx, 'area-partial', 'בסיס 5 ס״מ; שטח 30 סמ״ר', function () { chooseArea('partial'); }, true));
    areaButtons.push(controlButton(ctx, 'area-double', 'בסיס 14 ס״מ; שטח 168 סמ״ר', function () { chooseArea('double'); }, true));
    areaButtons.forEach(function (node) { node.disabled = true; });
  }

  var steps = [
    {
      mode: 'intro', tA: 'גיאומטריה חישובית במשולש עם אליהו',
      sub: 'שלושה שרטוטים, מסלול חישוב אחד: בודקים אפשרות, מחברים נתונים ומחשבים.',
      tip: 'שלום, אני אליהו. לפני שמחשבים, בודקים שהמשולש אפשרי. אחר כך בוחרים כל פעם את הנתון והמשפט הדרושים לצעד הבא.',
      eq: m('a + b > c') + ' · ' + m('A + B + C = 180°'),
      note: 'נחשב צלע מהיקף, זוויות פנימיות וחיצוניות, גובה מתוך משולש ישר־זווית ושטח. בכל שרטוט אפשר לגרור, ללחוץ על כפתורים או להשתמש במקלדת.',
      cue: 'מתחילים מבקרת נתונים', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'הצלע צריכה גם לסגור וגם להתאים',
      sub: 'AB = 5 ו־AC = 7 ס״מ. מצא BC כך שההיקף יהיה 20 ס״מ. גרור את C, השתמש בכפתורים או בחיצים; Enter או Space בודקים.',
      tip: 'המצב הראשון הוא קו ישר, לא משולש. חפש צלע שמתאימה להיקף וגם מקיימת את אי־שוויון המשולש ממש.',
      aspect: [W, H], alt: 'מודל מעגלי אורכים: AB נשארת 5, AC נשארת 7, והידית C משנה את BC. בקצה 12 שלוש הנקודות על ישר; קיצור BC סוגר משולש.',
      cue: 'מצא צלע והוכח שהנתונים אפשריים', cueDone: 'הצלע וההיקף אומתו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'sideHandle', text: 'גרור את C, או שנה את BC בכפתורים או בחיצים. אחרי החישוב לחץ בדיקה או Enter.' }, setup: closureScene
    },
    {
      mode: 'quiz', tA: 'מהיקף לצלע — ואז בדיקה',
      sub: 'למשולש שתי צלעות באורך 5 ו־7 ס״מ והיקף 20 ס״מ. איזו צלע שלישית מתאימה לכל הנתונים?',
      tip: 'חסר מההיקף את שתי הצלעות הידועות, ואז בדוק שהצלע החדשה נמצאת בין ההפרש לסכום שלהן.',
      btn: 'המשך ←', win: 'נכון. שמונה מתאימה גם להיקף וגם לאי־שוויון המשולש.', wrongSay: 'היקף הוא סכום כל שלוש הצלעות; לאחר חילוץ הצלע צריך גם לבדוק סגירה ממש.',
      opts: [
        { t: m('12') + ' ס״מ', f: 'זה סכום שתי הצלעות הידועות. ההיקף יהיה 24 ולא 20; גם ' + m('5 + 7 = 12') + ' נותן קו ישר, לא משולש.' },
        { t: m('8') + ' ס״מ', c: true, f: m('20 − 5 − 7 = 8') + ' ס״מ. ' + m('2 < 8 < 12') + ', וכל אי־שוויונות המשולש מתקיימים.' },
        { t: m('2') + ' ס״מ', f: 'זה הפרש הצלעות, לא הצלע החסרה מההיקף. ההיקף יהיה 14; גם ' + m('2 + 5 = 7') + ' אינו משולש לא־מנוון.' },
        { t: m('20') + ' ס״מ', f: '20 הוא ההיקף הכולל, לא הצלע השלישית. ההיקף יהיה 32; גם ' + m('5 + 7 < 20') + ' מונע משולש.' }
      ],
      hints: ['הצלע החסרה היא ההיקף פחות שתי הצלעות הידועות: ' + m('20 − 5 − 7') + '.', 'לצלעות חיוביות 5, 7 ו־c, בדוק ' + m('7 − 5 < c < 7 + 5') + '.']
    },
    {
      mode: 'scene', tA: 'זווית פנימית מובילה לחיצונית',
      sub: 'זווית A נשארת 50°. מצא C = 70°. גרור את A, השתמש בכפתורים או בחיצים; Enter או Space בודקים.',
      tip: 'זהו משולש כללי: אין שוקיים מסומנות כשוות. סכום הזוויות ייתן את B; ההמשך CE של BC ייתן את הזווית החיצונית ב־C.',
      aspect: [W, H], alt: 'משולש ABC כללי עם זווית A קבועה 50 מעלות. גרירת A משנה את B ואת C. BC ממשיכה דרך C אל E, וקשת נפרדת מסמנת את הזווית החיצונית ACE.',
      cue: 'מצא B, בדוק C, והסבר את הזווית החיצונית', cueDone: 'שרשרת הזוויות אומתה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'angleHandle', text: 'ל־A ול־C יחד 120 מעלות. שנה את B בחיצים, בכפתורים או בגרירה, ואז בדוק.' }, setup: angleScene
    },
    {
      mode: 'quiz', tA: 'מתחילים דווקא מהזווית החיצונית',
      sub: 'במשולש ABC, הזווית A היא 45°. B, C ו־E על ישר, ו־C בין B ל־E. הזווית החיצונית ACE היא 120°. מה גודל B?',
      tip: 'קודם מצא את הזווית הפנימית C, שמשלימה את ACE ל־180 מעלות. אחר כך השתמש בסכום זוויות המשולש.',
      btn: 'המשך ←', win: 'נכון. C היא שישים מעלות, ולכן B היא שבעים וחמש מעלות.', wrongSay: '120 מעלות היא זווית חיצונית. אל תכניס אותה לסכום שלוש הזוויות הפנימיות.',
      opts: [
        { t: m('15°'), f: 'קיבלת ' + m('180° − 45° − 120°') + ', אך 120 מעלות היא הזווית החיצונית ולא C הפנימית.' },
        { t: m('60°'), f: 'זהו גודל C: ' + m('180° − 120° = 60°') + '. עדיין צריך למצוא את B מתוך סכום זוויות המשולש.' },
        { t: m('75°'), c: true, f: m('C = 180° − 120° = 60°') + ', ואז ' + m('B = 180° − 45° − 60° = 75°') + '. אפשר גם ' + m('B = 120° − 45°') + '.' },
        { t: m('120°'), f: 'העתקת את הזווית החיצונית. היא שווה לסכום A ו־B, לא ל־B לבדה; לכן צריך לחסר 45 מעלות.' }
      ],
      hints: ['הזוויות ACB ו־ACE צמודות על ישר; סכומן 180 מעלות.', 'מצא קודם ' + m('C = 60°') + ', ואז חשב ' + m('180° − 45° − 60°') + '.']
    },
    {
      mode: 'scene', tA: 'מצלע לגובה — ומגובה לשטח',
      sub: 'AB = 13, BD = 5, DC = 9 ס״מ; D על BC ו־AD מאונך ל־BC. גרור את A, השתמש בכפתורים או בחיצים; Enter או Space בודקים גובה. אחר כך בחר בסיס ושטח.',
      tip: 'אל תשתמש בשוק 13 בתור גובה. המשולש ABD ישר־זווית ב־D, ולכן פיתגורס ייתן את AD. השטח של ABC משתמש בכל BC.',
      aspect: [W, H], alt: 'משולש ABC עם D בתוך BC וגובה AD מסומן מאונך. BD שווה 5, DC שווה 9. הידית A משנה את הגובה ואת אורך AB במודל; נדרש להתאים ל־AB הנתונה 13, ואז לבחור שטח.',
      cue: 'אמת גובה, חבר בסיס, ובחר חישוב שטח', cueDone: 'שלושת צעדי החישוב אומתו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'heightHandle', text: 'מצא שורש חיובי של 13 בריבוע פחות 5 בריבוע. גרור או שנה בכפתורים ובחיצים; אחר כך אמת ובחר שטח.' }, setup: heightAreaScene
    },
    {
      mode: 'quiz', tA: 'אותו מסלול — נתונים חדשים',
      sub: 'במשולש ABC, D על הקטע BC ו־AD מאונך ל־BC. AB = 10, BD = 6, DC = 5 ס״מ. מה שטח ABC?',
      tip: 'מצא את AD באמצעות ABD ישר־הזווית, חבר את BD ו־DC, ורק אז חשב מחצית בסיס כפול גובה.',
      btn: 'המשך ←', win: 'נכון. הגובה שמונה, הבסיס אחד־עשר, והשטח ארבעים וארבעה סמ״ר.', wrongSay: 'יש כאן שני משולשים: פיתגורס עובד ב־ABD; השטח המבוקש הוא של ABC עם הבסיס המלא BC.',
      opts: [
        { t: m('24') + ' סמ״ר', f: 'חישבת ' + m('6 × 8 ÷ 2 = 24') + ', וזה שטח ABD בלבד. הבסיס של ABC הוא ' + m('6 + 5 = 11') + ' ס״מ.' },
        { t: m('40') + ' סמ״ר', f: 'חישבת ' + m('10 × 8 ÷ 2 = 40') + ', אך AB אינו בסיס שמאונך ל־AD. הגובה AD מתאים לבסיס BC באורך 11.' },
        { t: m('88') + ' סמ״ר', f: 'חישבת ' + m('11 × 8 = 88') + '. זה שטח מלבן בעל אותו בסיס וגובה; שטח המשולש הוא מחצית המכפלה.' },
        { t: m('44') + ' סמ״ר', c: true, f: 'ב־ABD: ' + m('AD² = 10² − 6² = 64') + ', ולכן ' + m('AD = 8') + ' ס״מ. ' + m('BC = 6 + 5 = 11') + ' ס״מ, ולכן ' + m('S = 11 × 8 ÷ 2 = 44') + ' סמ״ר.' }
      ],
      hints: ['AB הוא היתר של ABD, ולכן ' + m('AD² = 10² − 6²') + '. קח שורש חיובי.', 'הבסיס המלא הוא ' + m('BC = 6 + 5 = 11') + '. חשב מחצית של 11 כפול הגובה שמצאת.']
    },
    {
      mode: 'quiz', tA: 'בודקים דוח חישוב לפני שמאשרים',
      sub: 'בדוח נכתב: צלעות המשולש הן 4, 9, 13 ס״מ; היקפו 26 ס״מ ושטחו 18 סמ״ר. איזו ביקורת נכונה?',
      tip: 'היקף מחושב נכון אינו מוכיח שהמשולש קיים. בדוק קודם את הצלע הארוכה מול סכום שתי האחרות.',
      btn: 'לסיכום ←', win: 'נכון. הצלעות אינן סוגרות משולש לא־מנוון; אסור לאשר שטח חיובי אפילו כשההיקף חושב נכון.', wrongSay: 'בדוק אי־שוויון ממש. שוויון בין סכום שתי צלעות לשלישית נותן מקרה ישר, לא משולש בעל שטח חיובי.',
      opts: [
        { t: 'הדוח תקין: ההיקף 26 ולכן גם השטח אפשרי', f: 'אכן ' + m('4 + 9 + 13 = 26') + ', אך ' + m('4 + 9 = 13') + '. היקף נכון אינו הופך נתונים בלתי אפשריים למשולש.' },
        { t: 'הצלעות אינן יוצרות משולש לא־מנוון', c: true, f: m('4 + 9 = 13') + ' ולא גדול מ־13. שלוש נקודות במקרה זה על ישר; אין משולש בעל שטח חיובי, ולכן 18 סמ״ר אינו אפשרי.' },
        { t: 'המשולש ישר־זווית כי הצלע הארוכה היא סכום האחרות', f: 'משפט פיתגורס משווה ריבועים, לא אורכים. כאן ' + m('4² + 9² = 97 ≠ 169 = 13²') + '; ובנוסף אין משולש לא־מנוון.' },
        { t: 'המשולש אפשרי, ורק יחידות השטח שגויות', f: 'סמ״ר הן יחידות שטח מתאימות, אך הבעיה קודמת ליחידות: ' + m('4 + 9 = 13') + ' מונע משולש בעל שטח חיובי.' }
      ],
      hints: ['סכום שתי הצלעות הקצרות חייב להיות גדול ממש מן הצלע הארוכה.', 'בדוק ' + m('4 + 9 > 13') + '. האם מתקבל אי־שוויון או שוויון?']
    },
    {
      mode: 'finish', tA: 'חישבת וגם בדקת את המשולש',
      sub: 'הצלע, הזוויות והשטח מחוברים במסלול מנומק — לא מנחשים לפי מראה השרטוט.',
      tip: 'כל הכבוד. בדקת קיום, חילצת נתונים, בחרת משפט עם התנאים הנדרשים, וחישבת שטח רק אחרי שזיהית בסיס וגובה מאונכים.',
      cue: 'אפשר לשחק שוב ולחזור למסלולי החישוב', btn: 'שחק שוב ↻',
      finalLead: 'לצלעות חיוביות: כל שתי צלעות שסכומן גדול מהשלישית; במשולש סכום הזוויות 180°. פיתגורס רק במשולש ישר־זווית, ושטח עם גובה מאונך לבסיס:',
      formula: m('a + b > c') + ' · ' + m('A + B + C = 180°') + ' · ' + m('h² + d² = q²') + ' · ' + m('S = b × h ÷ 2')
    }
  ];

  window.NoamGame.boot({
    slug: 'triangle-computational-geometry-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חילוץ צלע מהיקף ובדיקת אפשרות', math: '20 − 5 − 7 = 8 · 2 < 8 < 12' },
      { step: 4, name: 'שרשרת זוויות פנימיות וחיצוניות', math: '180° − 120° = 60° · 180° − 45° − 60° = 75°' },
      { step: 6, name: 'חילוץ גובה וחישוב שטח משולב', math: 'h² = 100 − 36 = 64 · S = 11 × 8 ÷ 2 = 44' },
      { step: 7, name: 'בקרת נתונים ופסילת חישוב בלתי אפשרי', math: '4 + 9 = 13' }
    ]
  });
}());
