/** נושא 55: שילוב גאומטרי, שרשרת המשפטים. דף לימוד: /integrated-geometry-grade-8 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 310;
  var WARM = '#f59e0b', GOOD = '#166534';

  function clamp(v, low, high) { return Math.max(low, Math.min(high, v)); }
  function txt(x, y, value, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function dynText(id, size, colour) {
    return '<text id="' + id + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 16) + '" fill="' + (colour || PAL.ink) + '"></text>';
  }
  function put(ctx, id, x, y, value) {
    var node = ctx.el(id);
    node.setAttribute('x', x); node.setAttribute('y', y); node.textContent = value;
  }
  function ltr(s) { return '<bdi dir="ltr">' + s + '</bdi>'; }
  function handleMarkup(id, label, min, max, start) {
    return '<style>#' + id + ':focus-visible{outline:none}#' + id + ':focus-visible .dot{stroke:' + WARM + ';stroke-width:6}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min
      + '" aria-valuemax="' + max + '" aria-valuenow="' + start + '" aria-valuetext="' + label + '" style="cursor:grab">'
      + '<circle r="40" fill="transparent"/><circle class="dot" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function styleButton(node, label) {
    node.setAttribute('aria-label', label);
    node.style.minWidth = '44px'; node.style.minHeight = '44px';
    node.style.maxWidth = '100%'; node.style.whiteSpace = 'normal';
    node.addEventListener('focus', function () { node.style.outline = '3px solid ' + WARM; node.style.outlineOffset = '2px'; });
    node.addEventListener('blur', function () { node.style.outline = ''; node.style.outlineOffset = ''; });
    return node;
  }
  function controlButton(ctx, id, label, callback, ghost) {
    return styleButton(ctx.button(label, callback, { id: id, target: id, ghost: !!ghost }), label);
  }

  /** Shared input plumbing: drag, on-screen buttons and keyboard all call setValue and confirm. */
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
      value = clamp(Math.round(next), cfg.min, cfg.max);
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
    buttons.push(controlButton(ctx, cfg.id + '-minus', cfg.minus, function () { setValue(value - 1); }, true));
    buttons.push(controlButton(ctx, cfg.id + '-plus', cfg.plus, function () { setValue(value + 1); }, true));
    buttons.push(controlButton(ctx, cfg.id + '-check', cfg.checkLabel, confirm));
    handle.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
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

  /* ---------- סצנה 1: חפיפה ופיתגורס ---------- */
  function congruenceScene(ctx) {
    ctx.draw(txt(201, 28, 'AB = AC · BC = 12 · AD = 8', 17)
      + '<polygon points="81,250 321,250 201,90" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line id="cAlt" x1="201" y1="90" x2="201" y2="250" stroke="' + PAL.main + '" stroke-width="3" stroke-dasharray="7 5"/>'
      + '<path id="cRight" d="" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + txt(201, 78, 'A') + txt(66, 270, 'B') + txt(336, 270, 'C')
      + dynText('cD', 16) + dynText('cBD', 15, PAL.main) + dynText('cDC', 15, PAL.main)
      + handleMarkup('dHandle', 'הנקודה D על הבסיס; BD בין 0 ל־12', 0, 12, 2));
    wireSlider(ctx, {
      id: 'dHandle', label: 'מקמו את D כך ש־AD יהיה גובה וחוצה זווית: ', min: 0, max: 12, start: 2,
      minus: 'הזיזו את D צעד אחד שמאלה', plus: 'הזיזו את D צעד אחד ימינה', checkLabel: 'בדקו את מיקום D',
      aria: function (d) { return 'BD ' + d + ', DC ' + (12 - d) + (d === 6 ? '; AD הוא גובה' : '; AD אינו גובה'); },
      display: function (d) { return 'BD = ' + d + ' · DC = ' + (12 - d); },
      fromPointer: function (x) { return (x - 81) / 20; },
      render: function (d, handle) {
        var x = 81 + 20 * d;
        ctx.el('cAlt').setAttribute('x2', x);
        handle.setAttribute('transform', 'translate(' + x + ' 250)');
        put(ctx, 'cD', x, 292, 'D');
        put(ctx, 'cBD', (81 + x) / 2, 238, String(d));
        put(ctx, 'cDC', (x + 321) / 2, 238, String(12 - d));
        ctx.el('cRight').setAttribute('d', d === 6 ? 'M201 236 L215 236 L215 250' : '');
        ctx.caption(d === 6 ? m('ΔABD ≅ ΔACD') + ' · ' + m('BD = DC = 6') : m('BD = ' + d) + ' · ' + m('DC = ' + (12 - d)));
        ctx.note(d === 6
          ? 'כאן AD גובה וגם חוצה זווית, לכן שני המשולשים מקיימים זווית, צלע משותפת וזווית. מסקנה: ' + m('BD = DC = 6') + '. עכשיו פיתגורס ב־ABD: ' + m('6² + 8² = 100') + ', ולכן ' + m('AB = 10') + '.'
          : 'כאן BD ו־DC אינם שווים, ולכן אי אפשר לקבל חפיפה: AD אינו גובה וחוצה זווית. חפשו את D שבה שני החלקים שווים.');
      },
      check: function (d) {
        if (d !== 6) { ctx.sfx('error'); ctx.note('עוד לא. בחפיפה ' + m('ΔABD ≅ ΔACD') + ' מתקבל ' + m('BD = DC') + ', כלומר חצי מ־12.'); return false; }
        return true;
      },
      win: 'מצוין. החפיפה נתנה חצי בסיס 6, ועכשיו אפשר להפעיל פיתגורס במשולש ישר־זווית.'
    });
  }

  /* ---------- סצנה 2: דמיון ויחס שטחים ---------- */
  function similarityScene(ctx) {
    ctx.draw(txt(201, 24, 'AB = 10 · AD = 5 · DE ∥ BC', 17)
      + '<polygon points="201,40 61,270 341,270" fill="#fff" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<polygon id="sSmall" points="" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="3"/>'
      + txt(43, 280, 'B') + txt(359, 280, 'C')
      + dynText('sA', 16) + dynText('sD', 16) + dynText('sE', 16)
      + handleMarkup('sHandle', 'הנקודה D על AB; AD בין 1 ל־10', 1, 10, 2));
    wireSlider(ctx, {
      id: 'sHandle', label: 'מקמו את D כך ש־AD = 5. שטח ADE ידוע: 12. ', min: 1, max: 10, start: 2,
      minus: 'הקטינו את AD באחד', plus: 'הגדילו את AD באחד', checkLabel: 'בדקו את יחס הדמיון',
      aria: function (d) { return 'AD ' + d + ' מתוך AB שהוא 10'; },
      display: function (d) { return 'AD = ' + d + ' · AB = 10'; },
      fromPointer: function (x, y) { return (y - 40) / 23; },
      render: function (d, handle) {
        var t = d / 10;
        var dx = 201 - 140 * t, dy = 40 + 230 * t, ex = 201 + 140 * t;
        ctx.el('sSmall').setAttribute('points', '201,40 ' + dx + ',' + dy + ' ' + ex + ',' + dy);
        handle.setAttribute('transform', 'translate(' + dx + ' ' + dy + ')');
        put(ctx, 'sA', 201, 30, 'A');
        put(ctx, 'sD', dx - 16, dy + 4, 'D');
        put(ctx, 'sE', ex + 16, dy + 4, 'E');
        ctx.caption(m('AB ÷ AD = 10 ÷ ' + d));
        ctx.note(d === 5
          ? 'DE ∥ BC נותן משולשים דומים ביחס ' + m('10 ÷ 5 = 2') + '. יחס האורכים 2, ולכן יחס השטחים ' + m('2² = 4') + ' ושטח ABC ' + m('12 × 4 = 48') + '.'
          : 'בנקודה הזאת יחס הדמיון אינו 2. המשימה: AD = 5, ואז יחס הצלעות AB ל־AD הוא 2.');
      },
      check: function (d) {
        if (d !== 5) { ctx.sfx('error'); ctx.note('הנתון הוא AD = 5. הזיזו את D עד שהמרחק מ־A הוא 5.'); return false; }
        ctx.note('שרשרת: ' + m('DE ∥ BC') + ' ⇒ דמיון ⇒ יחס צלעות 2 ⇒ יחס שטחים 4 ⇒ ' + m('12 × 4 = 48') + '.', 'good');
        return true;
      },
      win: 'יפה. יחס הדמיון 2 עובר לשטחים בריבוע: פי 4 ולא פי 2.'
    });
  }

  /* ---------- סצנה 3: צירים ופיתגורס ---------- */
  function X(x) { return 40 + (x + 3) * 38; }
  function Y(y) { return 288 - y * 27; }
  function coordScene(ctx) {
    var grid = '', i;
    for (i = -3; i <= 5; i++) {
      grid += '<line x1="' + X(i) + '" y1="' + Y(0) + '" x2="' + X(i) + '" y2="' + Y(10) + '" stroke="' + PAL.line + '" stroke-width="' + (i === 0 ? 2.5 : 1) + '"/>'
        + txt(X(i), Y(0) + 16, i < 0 ? '−' + (-i) : i, 11);
    }
    for (i = 0; i <= 10; i++) {
      grid += '<line x1="' + X(-3) + '" y1="' + Y(i) + '" x2="' + X(5) + '" y2="' + Y(i) + '" stroke="' + PAL.line + '" stroke-width="1"/>';
    }
    ctx.draw(grid
      + '<line x1="' + X(-2) + '" y1="' + Y(1) + '" x2="' + X(4) + '" y2="' + Y(9) + '" stroke="' + PAL.ink + '" stroke-width="3"/>'
      + '<polyline id="qLegs" points="" fill="none" stroke="' + WARM + '" stroke-width="3"/>'
      + '<circle cx="' + X(-2) + '" cy="' + Y(1) + '" r="5" fill="' + PAL.ink + '"/><circle cx="' + X(4) + '" cy="' + Y(9) + '" r="5" fill="' + PAL.ink + '"/>'
      + txt(X(-2) - 8, Y(1) - 10, 'P(−2, 1)', 13) + txt(X(4) - 8, Y(9) - 10, 'Q(4, 9)', 13)
      + dynText('qLeg1', 14, GOOD) + dynText('qLeg2', 14, GOOD)
      + handleMarkup('rHandle', 'הנקודה R על ישר y = 1; x בין מינוס 2 ל־4', -2, 4, -2));
    wireSlider(ctx, {
      id: 'rHandle', label: 'מקמו את R על הקו האופקי של P כך ש־PRQ יהיה ישר־זווית ב־R. ', min: -2, max: 4, start: -2,
      minus: 'הזיזו את R שמאלה באחד', plus: 'הזיזו את R ימינה באחד', checkLabel: 'בדקו את R',
      aria: function (x) { return 'R בנקודה ' + (x < 0 ? 'מינוס ' + (-x) : x) + ' ו־1'; },
      display: function (x) { return 'R(' + (x < 0 ? '−' + (-x) : x) + ', 1)'; },
      fromPointer: function (x) { return (x - 40) / 38 - 3; },
      render: function (x, handle) {
        var good = x === 4;
        handle.setAttribute('transform', 'translate(' + X(x) + ' ' + Y(1) + ')');
        ctx.el('qLegs').setAttribute('points', X(-2) + ',' + Y(1) + ' ' + X(x) + ',' + Y(1) + ' ' + X(4) + ',' + Y(9));
        put(ctx, 'qLeg1', (X(-2) + X(x)) / 2, Y(1) + 30, good ? '6' : '');
        put(ctx, 'qLeg2', X(4) + 14, Y(5), good ? '8' : '');
        ctx.caption(good ? m('6² + 8² = 36 + 64 = 100') + ' · ' + m('PQ = 10') : m('R(' + (x < 0 ? '−' + (-x) : x) + ', 1)'));
        ctx.note(good
          ? 'R ו־Q באותו x, לכן RQ אנכי וניצב ל־PR האופקי. הניצבים: ' + m('4 − (−2) = 6') + ' ו־' + m('9 − 1 = 8') + '. סדר הזוג הוא (x, y).'
          : 'כאן הקטעים אינם ניצבים זה לזה על קווי הרשת. הניצב האנכי חייב להיות מעל R, באותו x של Q.');
      },
      check: function (x) {
        if (x !== 4) { ctx.sfx('error'); ctx.note('R צריכה לשבת ישר מתחת ל־Q: אותו x כמו של Q, ואותו y כמו של P.'); return false; }
        return true;
      },
      win: 'נהדר. קווי הרשת נתנו ניצבים 6 ו־8, ואז פיתגורס נותן אורך 10.'
    });
  }

  /* ---------- סצנה 4: שילוב שלושת המשפטים ---------- */
  var CHAIN = {
    c: 'חפיפה: ' + ltr('ΔABD ≅ ΔACD') + ', ולכן חצי בסיס ' + ltr('BD = 6'),
    p: 'פיתגורס: ' + ltr('6² + 8² = 100') + ', ולכן שוק ' + ltr('AB = 10'),
    s: 'דמיון: ' + ltr('20 ÷ 10 = 2') + ', ולכן שטח ' + ltr('48 × 4 = 192')
  };
  function chainScene(ctx) {
    var order = ['s', 'c', 'p'], done = false;
    ctx.draw(txt(201, 22, 'B(−6, 0) · C(6, 0) · A(0, 8)', 15)
      + '<polygon points="117,260 285,260 201,100" fill="' + PAL.soft + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line x1="201" y1="100" x2="201" y2="260" stroke="' + PAL.main + '" stroke-width="2" stroke-dasharray="6 4"/>'
      + txt(201, 90, 'A') + txt(104, 280, 'B') + txt(298, 280, 'C') + txt(201, 280, 'D', 14)
      + txt(150, 190, '10', 14, GOOD) + txt(228, 190, '8', 14, GOOD) + txt(160, 252, '6', 14, GOOD)
      + txt(70, 150, 'השוק במשולש הדומה: 20', 1, PAL.soft));
    var box = ctx.extra('');
    function render(focusId) {
      var html = '<div class="sceneStrip" style="padding:10px;gap:8px;flex-direction:column;align-items:stretch">'
        + '<b>סדרו את שלושת הצעדים: מי מזין את מי? שטח המשולש המקורי 48; משולש דומה לו בעל שוק 20.</b>'
        + '<span style="font-size:13px">בכל שורה כפתורי מעלה ומטה. אפשר גם לבחור כפתור ב־Tab ולהשתמש בחצי מעלה ומטה, או ב־Enter ו־Space.</span><ol style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px">';
      order.forEach(function (id, i) {
        html += '<li style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:160px">' + (i + 1) + '. ' + CHAIN[id] + '</span>'
          + '<button type="button" data-mv="' + id + '" data-dir="-1" aria-label="העלו למעלה: ' + CHAIN[id].replace(/<[^>]*>/g, '') + '" style="min-width:44px;min-height:44px"' + (done || i === 0 ? ' disabled' : '') + '>↑</button>'
          + '<button type="button" data-mv="' + id + '" data-dir="1" aria-label="הורידו למטה: ' + CHAIN[id].replace(/<[^>]*>/g, '') + '" style="min-width:44px;min-height:44px"' + (done || i === 2 ? ' disabled' : '') + '>↓</button></li>';
      });
      box.innerHTML = html + '</ol></div>';
      box.hidden = false;
      box.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('focus', function () { b.style.outline = '3px solid ' + WARM; b.style.outlineOffset = '2px'; });
        b.addEventListener('blur', function () { b.style.outline = ''; });
      });
      if (focusId) {
        var target = box.querySelector('[data-mv="' + focusId.id + '"][data-dir="' + focusId.dir + '"]') || box.querySelector('[data-mv="' + focusId.id + '"]:not([disabled])');
        if (target) target.focus();
      }
    }
    function move(id, dir) {
      if (done) return;
      var i = order.indexOf(id), j = i + dir;
      if (j < 0 || j > 2) return;
      order[i] = order[j]; order[j] = id;
      ctx.sfx('click');
      render({ id: id, dir: dir });
      ctx.note('הסדר הנוכחי: ' + order.map(function (k) { return { c: 'חפיפה', p: 'פיתגורס', s: 'דמיון' }[k]; }).join(', ') + '. לחצו על בדיקה כשהוא מוכן.');
    }
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-mv]') : null;
      if (b && !b.disabled) move(b.getAttribute('data-mv'), Number(b.getAttribute('data-dir')));
    });
    box.addEventListener('keydown', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-mv]') : null;
      if (!b) return;
      if (ev.key === 'ArrowUp') { ev.preventDefault(); move(b.getAttribute('data-mv'), -1); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); move(b.getAttribute('data-mv'), 1); }
    });
    controlButton(ctx, 'chain-check', 'בדקו את סדר השרשרת', function () {
      if (done) return;
      var key = order.join('');
      if (key !== 'cps') {
        ctx.sfx('error');
        ctx.note(order[0] !== 'c'
          ? 'הצעד הראשון חסר את הבסיס: בלי חפיפה אין עדיין חצי בסיס 6, ולכן פיתגורס לא יכול להתחיל.'
          : 'פיתגורס מגיע לפני הדמיון: יחס הדמיון 20 ÷ 10 דורש קודם את השוק 10 של המשולש המקורי.');
        return;
      }
      done = true;
      render(null);
      ctx.note('השרשרת שלמה: חצי בסיס 6 וגובה 8 נותנים שוק 10 ושטח ' + m('12 × 8 ÷ 2 = 48') + '. יחס הדמיון 2, ולכן שטח ' + m('48 × 4 = 192') + '.', 'good');
      ctx.caption(m('6 → 10 → 192'));
      ctx.sfx('correct'); ctx.solved();
      ctx.say('כל מסקנה הזינה את הצעד הבא: חפיפה, אחר כך פיתגורס, ואחר כך דמיון.', { mood: 'happy', attn: true });
    });
    ctx.register('chain', box);
    render(null);
    ctx.note('בסדר ההתחלתי הדמיון בא ראשון. מה צריך להיות ידוע לפניו?');
  }

  /* ---------- שאלות ---------- */
  var steps = [
    {
      mode: 'intro', tA: 'שרשרת המשפטים עם אליהו',
      sub: 'בשילוב גאומטרי משפט אחד נותן מסקנה, והמסקנה מזינה את המשפט הבא.',
      tip: 'שלום, אני אליהו. בכל צעד נשאל: מה המסקנה שמאפשרת את הצעד הבא? נבנה שלוש שרשראות: חפיפה ופיתגורס, דמיון ושטחים, וצירים עם פיתגורס.',
      eq: m('BD = 6') + ' → ' + m('AB = 10') + ' → ' + m('S = 192'),
      note: 'בכל סצנה אפשר לגרור, ללחוץ על כפתורי המסך או להשתמש במקלדת: Tab, חצים, Enter ו־Space.',
      cue: 'מתחילים בחפיפה', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'חפיפה נותנת חצי בסיס',
      sub: 'משולש ABC שווה־שוקיים, בסיס 12 וגובה AD = 8. מקמו את D בגרירה, בכפתורים או בחיצים; Enter או Space בודקים.',
      tip: 'AD גובה וגם חוצה זווית, ולכן שני המשולשים חופפים: זווית, צלע משותפת וזווית. מה זה אומר על BD ו־DC?',
      aspect: [W, H], alt: 'משולש שווה־שוקיים ABC עם בסיס 12 וגובה 8. הידית D נעה על הבסיס; כש־BD ו־DC שווים ל־6, AD הוא גובה.',
      cue: 'מצאו את D וחשבו את השוק', cueDone: 'החפיפה נתנה BD = 6. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'dHandle', text: 'הזיזו את D בגרירה, בכפתורים או בחיצים עד ש־BD ו־DC שווים. אחר כך Enter.' }, setup: congruenceScene
    },
    {
      mode: 'quiz', tA: 'אותה שרשרת, נתונים חדשים',
      sub: 'במשולש שווה־שוקיים בסיס 16 וגובה לבסיס 15. מה אורך השוק?',
      tip: 'קודם חצי בסיס מהחפיפה, ואחר כך פיתגורס במשולש ישר־זווית שהשוק הוא היתר שלו.',
      btn: 'המשך ←', win: 'נכון. חצי בסיס 8, וב־ABD: ' + m('8² + 15² = 289') + ', ולכן שוק 17.', wrongSay: 'בדקו איזה צעד בשרשרת נכשל: חצי הבסיס או הפעלת פיתגורס.',
      opts: [
        { t: m('17'), c: true, f: 'חצי בסיס ' + m('16 ÷ 2 = 8') + ', ואז ' + m('8² + 15² = 64 + 225 = 289') + ' ו־' + m('√289 = 17') + '.' },
        { t: m('√481'), f: 'השתמשתם בבסיס כולו, ' + m('16² + 15² = 481') + '. הצעד הראשון נכשל: הניצב ב־ABD הוא חצי בסיס, 8.' },
        { t: m('23'), f: 'חיברתם ניצבים, ' + m('8 + 15 = 23') + '. פיתגורס מחבר ריבועים ואז לוקח שורש.' },
        { t: m('15'), f: '15 הוא הגובה, אחד הניצבים. השוק הוא היתר ולכן ארוך מכל ניצב.' }
      ],
      hints: ['גובה במשולש שווה־שוקיים חוצה את הבסיס: ' + m('16 ÷ 2') + '.', 'השוק הוא היתר: ' + m('8² + 15²') + '.']
    },
    {
      mode: 'scene', tA: 'דמיון נותן יחס, והיחס נותן שטח',
      sub: 'DE ∥ BC, AB = 10 ו־AD = 5. שטח ADE הוא 12. מקמו את D בגרירה, בכפתורים או בחיצים; Enter או Space בודקים.',
      tip: 'מקביליות נותנת דמיון. יחס הצלעות הוא 2, אבל השטחים נמצאים ביחס הריבועי.',
      aspect: [W, H], alt: 'משולש ABC ובתוכו משולש קטן ADE ו־DE מקביל ל־BC. הידית D נעה לאורך AB; כאשר AD שווה 5 היחס הוא 2.',
      cue: 'מקמו D כך ש־AD = 5', cueDone: 'יחס הדמיון 2 נקבע. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'sHandle', text: 'הזיזו את D עד AD = 5: גרירה, כפתורים או חיצים, ואז Enter.' }, setup: similarityScene
    },
    {
      mode: 'quiz', tA: 'יחס אורכים, יחס שטחים',
      sub: 'שני משולשים דומים. צלע במשולש הקטן 4 ובצלע המתאימה במשולש הגדול 12. שטח הקטן 7. מה שטח הגדול?',
      tip: 'קודם יחס הדמיון, ואחר כך ריבוע של היחס מוכפל בשטח.',
      btn: 'המשך ←', win: 'נכון. יחס 3, יחס שטחים 9, ולכן ' + m('9 × 7 = 63') + '.', wrongSay: 'בדקו אם היחס עבר בריבוע לשטח.',
      opts: [
        { t: m('63'), c: true, f: m('12 ÷ 4 = 3') + ', ריבוע היחס ' + m('3² = 9') + ', ו־' + m('9 × 7 = 63') + '.' },
        { t: m('21'), f: 'הכפלתם ביחס עצמו, ' + m('3 × 7 = 21') + '. שטח גדל בריבוע היחס.' },
        { t: m('49'), f: 'העליתם בריבוע את השטח, ' + m('7² = 49') + '. הריבוע הוא של יחס הדמיון, לא של השטח.' },
        { t: m('9'), f: 'מצאתם רק את יחס השטחים ' + m('3² = 9') + ', אבל לא הכפלתם בשטח הקטן 7.' }
      ],
      hints: ['יחס הצלעות הוא ' + m('12 ÷ 4') + '.', 'שטח הגדול הוא שטח הקטן כפול ריבוע היחס.']
    },
    {
      mode: 'scene', tA: 'אורך ממערכת צירים',
      sub: 'P(−2, 1) ו־Q(4, 9). מקמו את R על הקו האופקי של P כך שהניצבים יתקבלו מקווי הרשת. גרירה, כפתורים או חיצים; Enter או Space בודקים.',
      tip: 'קראו הפרשים על הרשת: אופקי לפי x ואנכי לפי y. הזוג הוא (x, y), לא להפך.',
      aspect: [W, H], alt: 'מערכת צירים עם הנקודות P(−2, 1) ו־Q(4, 9). הידית R נעה על הקו האופקי y = 1; ב־R(4, 1) נוצר משולש ישר־זווית עם ניצבים 6 ו־8.',
      cue: 'השלימו משולש ישר־זווית על הרשת', cueDone: 'הניצבים 6 ו־8 נקראו מהצירים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rHandle', text: 'הזיזו את R בגרירה, בכפתורים או בחיצים עד שהיא מתחת ל־Q, ואז Enter.' }, setup: coordScene
    },
    {
      mode: 'quiz', tA: 'אורך הקטע PQ',
      sub: 'ניצבים של משולש ישר־זווית על הרשת הם 6 ו־8. מה אורך הקטע PQ שהוא היתר?',
      tip: 'הפרשים נותנים ניצבים; אחר כך פיתגורס מחבר ריבועים.',
      btn: 'המשך ←', win: 'נכון. ' + m('6² + 8² = 100') + ', ולכן ' + m('PQ = 10') + '.', wrongSay: 'בדקו איזה צעד נכשל: קריאת ההפרשים או פיתגורס.',
      opts: [
        { t: m('10'), c: true, f: m('36 + 64 = 100') + ' ו־' + m('√100 = 10') + '.' },
        { t: m('14'), f: 'חיברתם ניצבים, ' + m('6 + 8 = 14') + '. היתר קצר מסכום הניצבים.' },
        { t: m('48'), f: 'כפלתם ניצבים, ' + m('6 × 8 = 48') + '. זה פעמיים שטח המשולש, לא אורך היתר.' },
        { t: m('8'), f: 'לקחתם רק את ההפרש האנכי. האורך מחבר את שני ההפרשים במשפט פיתגורס.' }
      ],
      hints: ['ריבוע היתר שווה לסכום ריבועי הניצבים.', m('36 + 64') + ' ואז שורש.']
    },
    {
      mode: 'scene', tA: 'שלושה משפטים בשרשרת אחת',
      sub: 'B(−6, 0), C(6, 0), A(0, 8). סדרו את צעדי השרשרת בכפתורי מעלה ומטה או בחיצים, ואז בדקו.',
      tip: 'חפיפה נותנת חצי בסיס, פיתגורס נותן שוק, ורק אז יחס הדמיון מחשב שטח.',
      aspect: [W, H], alt: 'משולש שווה־שוקיים ABC בצירים: B(−6, 0), C(6, 0), A(0, 8), גובה AD, חצי בסיס 6, שוק 10. מתחת רשימת שלושה צעדים לסידור.',
      cue: 'סדרו חפיפה, פיתגורס ודמיון', cueDone: 'השרשרת הושלמה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'chain', text: 'בחרו כפתור ↑ או ↓ ב־Tab, והשתמשו ב־Enter, ב־Space או בחצים.' }, setup: chainScene
    },
    {
      mode: 'quiz', tA: 'שטח המשולש הדומה',
      sub: 'שטח המשולש המקורי 48 והשוק שלו 10. במשולש דומה לו השוק הוא 20. מה שטח המשולש הדומה?',
      tip: 'יחס הדמיון הוא 2; השטח גדל בריבוע היחס.',
      btn: 'לסיכום ←', win: 'נכון. ' + m('48 × 4 = 192') + '.', wrongSay: 'בדקו איזה צעד נכשל: יחס הדמיון או הריבוע שלו.',
      opts: [
        { t: m('192'), c: true, f: m('20 ÷ 10 = 2') + ', ' + m('2² = 4') + ', ו־' + m('48 × 4 = 192') + '.' },
        { t: m('96'), f: 'הכפלתם ביחס עצמו, ' + m('48 × 2 = 96') + '. השטח גדל בריבוע היחס, פי 4.' },
        { t: m('384'), f: 'הכפלתם ביחס בשלישית, ' + m('48 × 2³ = 384') + '. זה יחס נפחים, ולא יחס שטחים.' },
        { t: m('48'), f: '48 הוא השטח של המשולש המקורי. המשולש הדומה גדול יותר, ולכן השטח גדל.' }
      ],
      hints: ['יחס הצלעות הוא ' + m('20 ÷ 10') + '.', 'שטח חדש: ' + m('48 × 2²') + '.']
    },
    {
      mode: 'finish', tA: 'חיברתם משפטים לשרשרת',
      sub: 'כל מסקנה הפכה לנתון בצעד הבא: חפיפה, פיתגורס, דמיון ושטח.',
      tip: 'כל הכבוד. לפני כל צעד שאלתם מה כבר ידוע ומה המשפט הבא.',
      cue: 'אפשר לשחק שוב או לנסות את הבונוס', btn: 'שחק שוב ↻',
      finalLead: 'שרשרת טובה כוללת מסקנה בכל חוליה. הנוסחאות המרכזיות:',
      formula: m('a² + b² = c²') + ' · ' + m('S₂ = S₁ × k²') + ' · ' + m('d² = Δx² + Δy²')
    }
  ];

  window.NoamGame.boot({
    slug: 'integrated-geometry-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חפיפה, חצי בסיס ופיתגורס', math: '8² + 15² = 289' },
      { step: 4, name: 'דמיון ויחס שטחים', math: '12 ÷ 4 = 3 · 9 × 7 = 63' },
      { step: 6, name: 'אורך ממערכת צירים', math: '6² + 8² = 100' },
      { step: 8, name: 'שרשרת משפטים וצמיחת שטח', math: '48 × 2² = 192' }
    ],
    bonus: {
      label: 'בונוס: שתי שרשראות חדשות', closeLabel: 'סגרו את הבונוס',
      hint: 'בחרו מספר בכפתורים או בשדה, ולחצו בדיקה.',
      setup: function (box) {
        var items = [
          { q: 'משולש שווה־שוקיים: בסיס 10, גובה 12. מה השוק?', a: 13, ok: 'חצי בסיס 5; ' + m('5² + 12² = 169') + '; שוק 13.', no: 'הצעד הראשון הוא חצי בסיס, 5, ואחר כך פיתגורס.' },
          { q: 'משולשים דומים ביחס 3, ושטח הקטן 5. מה שטח הגדול?', a: 45, ok: m('3² = 9') + ' ו־' + m('9 × 5 = 45') + '.', no: 'היחס עולה בריבוע: ' + m('3² = 9') + ', ואז כופלים ב־5.' }
        ];
        var idx = 0, val = 1, out;
        box.innerHTML = '<div class="bTitle">שתי שרשראות חדשות</div><div class="bSub" data-q></div>'
          + '<div dir="ltr" style="display:flex;gap:8px;justify-content:center;align-items:center">'
          + '<button type="button" data-d="-1" aria-label="הקטן באחד" style="min-height:44px;min-width:44px">−</button>'
          + '<span class="var math" data-val dir="ltr" aria-live="polite">1</span>'
          + '<button type="button" data-d="1" aria-label="הגדל באחד" style="min-height:44px;min-width:44px">+</button>'
          + '<button type="button" data-d="10" aria-label="הגדל בעשרה" style="min-height:44px;min-width:44px">+10</button></div>'
          + '<label class="bSub" style="display:flex;gap:8px;justify-content:center;align-items:center">מספר: <input type="number" min="1" max="200" data-in dir="ltr" style="min-height:44px;min-width:80px;font-size:16px"></label>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדיקה</button>'
          + '<div class="bOk" data-out role="status" aria-live="polite"></div>';
        out = box.querySelector('[data-out]');
        var valEl = box.querySelector('[data-val]'), inp = box.querySelector('[data-in]');
        function show() { box.querySelector('[data-q]').textContent = items[idx].q + ' (חלק ' + (idx + 1) + ' מתוך 2)'; val = 1; valEl.textContent = '1'; inp.value = ''; }
        box.querySelectorAll('[data-d]').forEach(function (b) {
          b.addEventListener('click', function () { val = clamp(val + Number(b.getAttribute('data-d')), 1, 200); valEl.textContent = String(val); inp.value = ''; });
        });
        inp.addEventListener('input', function () { var n = Number(inp.value); if (n >= 1) { val = clamp(Math.round(n), 1, 200); valEl.textContent = String(val); } });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var it = items[idx];
          if (val === it.a) {
            out.innerHTML = '';
            out.append(document.createTextNode(idx === 1 ? 'נכון, סיימתם את הבונוס. ' : 'נכון. '));
            out.insertAdjacentHTML('beforeend', it.ok.replace(/\u2066([^\u2069]*)\u2069/g, '<bdi dir="ltr">$1</bdi>'));
            if (idx < 1) { idx += 1; show(); }
          } else {
            out.textContent = it.no.replace(/[\u2066\u2069]/g, '');
          }
        });
        show();
      }
    }
  });
}());
