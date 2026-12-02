/** נושא 10: מערכת הצירים — יישומים; דף לימוד: /coordinate-plane-applications-grade-7. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 342, OX = 201, OY = 174, UNIT = 28, MUTED = '#526078';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function num(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function an(v) { return v < 0 ? 'מינוס ' + Math.abs(v) : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function px(x) { return OX + UNIT * x; }
  function py(y) { return OY - UNIT * y; }
  function label(x, y, value, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="' + (anchor || 'middle')
      + '" font-family="Heebo,sans-serif" font-weight="700" font-size="' + (size || 14) + '" fill="' + (colour || PAL.ink) + '">' + value + '</text>';
  }
  function mark(x, y, letter, dx, dy) {
    return '<circle cx="' + px(x) + '" cy="' + py(y) + '" r="6" fill="' + PAL.ink + '" stroke="#fff" stroke-width="2"/>'
      + label(px(x) + (dx || 0), py(y) + (dy || -13), letter, 15);
  }
  function grid() {
    var out = '<style>.cpHandle:focus-visible{outline:none}.cpHandle:focus-visible .cpDot{stroke:#f59e0b;stroke-width:6}'
      + '.cpControls{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:8px}'
      + '.cpControls button,#sceneRow button{min-width:44px;min-height:44px;padding:8px 12px;white-space:normal}'
      + '.cpControls button{border:2px solid ' + PAL.line + ';border-radius:10px;background:#fff;color:' + PAL.ink + ';font:700 15px Heebo,sans-serif;cursor:pointer}'
      + '.cpControls button[aria-disabled="true"]{opacity:.4;cursor:default}'
      + '.cpControls button:focus-visible,#sceneRow button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '.cpReadout{padding:8px;font-weight:700;text-align:center;line-height:1.7;overflow-wrap:anywhere}</style>'
      + '<rect x="40" y="28" width="322" height="292" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.5"/>';
    for (var i = -5; i <= 5; i++) {
      if (i !== 0) out += '<line x1="' + px(i) + '" y1="28" x2="' + px(i) + '" y2="320" stroke="' + PAL.line + '" stroke-width=".7"/>'
        + '<line x1="40" y1="' + py(i) + '" x2="362" y2="' + py(i) + '" stroke="' + PAL.line + '" stroke-width=".7"/>';
    }
    out += '<path d="M40 ' + OY + ' H374 M' + OX + ' 320 V18" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + label(384, OY + 5, 'x', 18) + label(OX + 12, 19, 'y', 18) + label(OX - 10, OY + 16, '0', 11, MUTED);
    for (var t = -5; t <= 5; t++) {
      if (t) out += label(px(t), OY + 15, num(t), 10, MUTED) + label(OX - 8, py(t) + 4, num(t), 10, MUTED, 'end');
    }
    return out;
  }
  function handle(id, name) {
    return '<g id="' + id + '" class="cpHandle" tabindex="0" role="button" aria-label="' + name
      + '" style="cursor:grab"><circle r="40" fill="transparent"/><circle class="cpDot" r="9" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function btns(list) {
    return '<div class="cpControls" dir="ltr">' + list.map(function (a) {
      return '<button type="button" id="' + a[0] + '" data-k="' + a[1] + '" aria-label="' + a[2] + '">' + a[3] + '</button>';
    }).join('') + '</div>';
  }
  var DIRS = [['Left', '←', 'שמאלה'], ['Right', '→', 'ימינה'], ['Up', '↑', 'למעלה'], ['Down', '↓', 'למטה']];
  var KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  // Shared scene: a movable point, optional axis lock, per-round checks (scenes 1, 2 and 4).
  function pointScene(cfg) {
    return function (ctx) {
      var r = 0, R = cfg.rounds[0], x = R.start[0], y = R.start[1], done = false, g = '';
      cfg.rounds.forEach(function (q, i) { g += '<g id="gr' + i + '"' + (i ? ' display="none"' : '') + '>' + q.fixed + '</g>'; });
      ctx.draw(grid() + '<path id="gp" fill="' + PAL.soft + '" fill-opacity=".6" stroke="' + PAL.main + '" stroke-width="3"/>' + g
        + '<text id="gl" direction="ltr" font-family="Heebo,sans-serif" font-size="15" font-weight="700" fill="' + PAL.main + '"></text>'
        + handle('gh', 'הנקודה הניידת'));
      var box = ctx.extra(cfg.given + '<div class="cpReadout" id="gr" role="status" aria-live="polite"></div>'
        + btns(DIRS.map(function (a) { return ['gb' + a[0], a[0], 'הזז את הנקודה ' + a[2] + ' ביחידה אחת', a[1]]; })));
      var node = ctx.el('gh');
      function allowed(k) { return !(R.lock === 'h' && (k === 'Up' || k === 'Down')) && !(R.lock === 'v' && (k === 'Left' || k === 'Right')); }
      function render() {
        ctx.el('gp').setAttribute('d', cfg.shape(r, x, y));
        node.setAttribute('transform', 'translate(' + px(x) + ' ' + py(y) + ')');
        node.setAttribute('aria-label', cfg.name + ', איקס ' + an(x) + ', וואי ' + an(y) + '; חיצים להזזה; Enter או רווח לבדיקה');
        ctx.el('gl').textContent = cfg.name === 'D' ? '' : '';
        var gl = ctx.el('gl'); gl.textContent = R.letter; gl.setAttribute('x', px(x) + 15); gl.setAttribute('y', py(y) - 13);
        box.querySelector('#gr').innerHTML = R.read(x, y);
        DIRS.forEach(function (a) { box.querySelector('#gb' + a[0]).setAttribute('aria-disabled', String(!allowed(a[0]))); });
        ctx.caption(R.cap);
      }
      function setPoint(nx, ny) {
        if (done) return;
        x = R.lock === 'v' ? R.start[0] : clamp(nx, R.lim[0], R.lim[1]);
        y = R.lock === 'h' ? R.start[1] : clamp(ny, R.lim[2], R.lim[3]);
        render();
      }
      function move(k) { if (allowed(k)) setPoint(x + KEYS['Arrow' + k][0], y + KEYS['Arrow' + k][1]); }
      function check() {
        if (done) return;
        if (!R.ok(x, y)) { ctx.note(R.bad(x, y)); ctx.sfx('error'); return; }
        if (r + 1 < cfg.rounds.length) {
          ctx.note(R.good, 'good'); ctx.sfx('correct');
          ctx.el('gr' + r).setAttribute('display', 'none'); r++; R = cfg.rounds[r];
          ctx.el('gr' + r).removeAttribute('display'); x = R.start[0]; y = R.start[1]; render();
        } else { done = true; ctx.note(R.good, 'good'); ctx.solved(); ctx.sfx('correct'); }
      }
      box.querySelectorAll('[data-k]').forEach(function (b) { b.addEventListener('click', function () { move(b.getAttribute('data-k')); }); });
      node.addEventListener('keydown', function (e) {
        if (KEYS[e.key]) { e.preventDefault(); move(e.key.slice(5)); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); }
      });
      ctx.drag(node, { move: function (a, b) { setPoint(Math.round((a - OX) / UNIT), Math.round((OY - b) / UNIT)); }, end: check });
      ctx.button('בדוק את המיקום', check, { id: 'gCheck', target: 'gCheck' });
      render();
      ctx.note('גרור את הנקודה, או לחץ על כפתורי החיצים. במקלדת: Tab אל הנקודה, חיצים להזזה, Enter או רווח לבדיקה. שחרור הגרירה גם בודק.');
    };
  }
  var s1 = pointScene({
    name: 'הנקודה B או D', given: '<div class="cpReadout">נקודות קבועות: <bdi dir="ltr">A(−4, 2)</bdi> ו־<bdi dir="ltr">C(3, −4)</bdi></div>',
    shape: function (r, x, y) { return r ? 'M' + px(3) + ' ' + py(-4) + ' L' + px(x) + ' ' + py(y) : 'M' + px(-4) + ' ' + py(2) + ' L' + px(x) + ' ' + py(y); },
    rounds: [
      { fixed: mark(-4, 2, 'A', -15, -12), start: [0, 2], lock: 'h', lim: [-5, 5, 2, 2], letter: 'B',
        cap: 'על קו אופקי: מרחק הוא הפרש שיעורי x, הגדול פחות הקטן.',
        read: function (x, y) { return 'B' + m(pair(x, y)) + ' · המרחק ' + m('AB = ' + x + ' − (−4) = ' + (x + 4)) + ' · יעד: 7'; },
        ok: function (x) { return x === 3; },
        bad: function (x) { return 'בדוק שוב את ההפרש, כולל הסימן של השיעור השלילי: ' + m('AB = ' + x + ' − (−4) = ' + (x + 4)) + ', והיעד הוא 7. מחסרים שיעור שלילי, לא מחברים.'; },
        good: 'נכון, ' + m('B(3, 2)') + '. עכשיו סבב שני: הזז את D על העמודה עד ש־CD יהיה 6.' },
      { fixed: mark(3, -4, 'C', 15, 18), start: [3, 0], lock: 'v', lim: [3, 3, -5, 5], letter: 'D',
        cap: 'על קו אנכי: מרחק הוא הפרש שיעורי y, הגדול פחות הקטן.',
        read: function (x, y) { return 'D' + m(pair(x, y)) + ' · המרחק ' + m('CD = ' + y + ' − (−4) = ' + (y + 4)) + ' · יעד: 6'; },
        ok: function (x, y) { return y === 2; },
        bad: function (x, y) { return 'בדוק שוב את ההפרש, כולל הסימן של השיעור השלילי: ' + m('CD = ' + y + ' − (−4) = ' + (y + 4)) + ', והיעד הוא 6.'; },
        good: 'נכון. ההפרש בין שיעורי x: ' + m('3 − (−4) = 7') + '. ההפרש בין שיעורי y: ' + m('2 − (−4) = 6') + '.' }
    ]
  });
  var s2 = pointScene({
    name: 'נקודה אס', given: '<div class="cpReadout">נתון: <bdi dir="ltr">P(−3, −2), Q(2, −2), R(2, 1)</bdi></div>',
    shape: function (r, x, y) { return 'M' + px(-3) + ' ' + py(-2) + ' L' + px(2) + ' ' + py(-2) + ' L' + px(2) + ' ' + py(1) + ' L' + px(x) + ' ' + py(y) + ' Z'; },
    rounds: [{ fixed: mark(-3, -2, 'P', -15, 18) + mark(2, -2, 'Q', 15, 18) + mark(2, 1, 'R', 15, -10), start: [0, 0], lim: [-4, 4, -4, 4], letter: 'S',
      cap: 'בצלע אנכית איקס קבוע; בצלע אופקית וואי קבוע.',
      read: function (x, y) { return 'S' + m(pair(x, y)) + ' · ל־P ול־S אותו x? ' + (x === -3 ? 'כן' : 'לא') + ' · ל־R ול־S אותו y? ' + (y === 1 ? 'כן' : 'לא'); },
      ok: function (x, y) { return x === -3 && y === 1; },
      bad: function (x, y) { return 'ל־S צריך את ה־x של P ואת ה־y של R. המיקום הנוכחי הוא ' + m(pair(x, y)) + '.'; },
      good: 'נכון, ' + m('S(−3, 1)') + '. רוחב ' + m('2 − (−3) = 5') + ', גובה ' + m('1 − (−2) = 3') + ', היקף ' + m('2 × (5 + 3) = 16') + ', שטח ' + m('5 × 3 = 15') + '.' }]
  });
  var s4 = pointScene({
    name: 'הקודקוד T', given: '<div class="cpReadout">קבוע: <bdi dir="ltr">P(−3, −2)</bdi>; T נע עם x בין −2 ל־5 ו־y בין −1 ל־5</div>',
    shape: function (r, x, y) { return 'M' + px(-3) + ' ' + py(-2) + ' L' + px(x) + ' ' + py(-2) + ' L' + px(x) + ' ' + py(y) + ' L' + px(-3) + ' ' + py(y) + ' Z'; },
    rounds: [{ fixed: mark(-3, -2, 'P', -15, 18), start: [0, 0], lim: [-2, 5, -1, 5], letter: 'T',
      cap: 'רוחב וגובה מהפרשי שיעורים; היקף ושטח הם שני חישובים שונים.',
      read: function (x, y) {
        var w = x + 3, h = y + 2;
        return 'T' + m(pair(x, y)) + ' · רוחב ' + m(w) + ' · גובה ' + m(h) + ' · היקף ' + m(2 * (w + h)) + ' · שטח ' + m(w * h) + ' · יעד: שטח 20';
      },
      ok: function (x, y) { return (x + 3) * (y + 2) === 20; },
      bad: function (x, y) { return 'השטח הנוכחי הוא ' + m((x + 3) + ' × ' + (y + 2) + ' = ' + (x + 3) * (y + 2)) + ', והיעד 20. שטח הוא רוחב × גובה, לא סכום ולא היקף.'; },
      good: 'נכון, ' + m('T(2, 2)') + ' או ' + m('T(1, 3)') + ': ' + m('5 × 4 = 20') + ', והיקף ' + m('2 × (5 + 4) = 18') + '. שטח והיקף הם שני חישובים שונים מאותם הפרשים.' }]
  });
  // Scene 3: predict a path length, then walk the path one unit at a time.
  function pathScene(ctx) {
    var s = 0, pred = 0, done = false, TOTAL = 12;
    function at(k) { return k <= 4 ? [-4, -3 + k] : (k <= 9 ? [k - 8, 1] : [1, 10 - k]); }
    ctx.draw(grid() + '<path d="M' + px(-4) + ' ' + py(-3) + ' L' + px(-4) + ' ' + py(1) + ' L' + px(1) + ' ' + py(1) + ' L' + px(1) + ' ' + py(-2)
      + '" fill="none" stroke="' + PAL.main + '" stroke-width="3" stroke-dasharray="6 4"/>'
      + mark(-4, -3, 'A', -15, 18) + mark(-4, 1, 'B', -15, -10) + mark(1, 1, 'C', 15, -10) + mark(1, -2, 'D', 15, 18)
      + handle('pw', 'ההולך'));
    var box = ctx.extra('<div class="cpReadout">מסלול: <bdi dir="ltr">A(−4, −3) → B(−4, 1) → C(1, 1) → D(1, −2)</bdi></div>'
      + '<div class="cpReadout" id="pr" role="status" aria-live="polite"></div>'
      + btns([['pM', 'pm', 'הקטן את החיזוי ביחידה', 'חיזוי −'], ['pP', 'pp', 'הגדל את החיזוי ביחידה', 'חיזוי +'],
        ['pB', 'sb', 'צעד אחורה', 'צעד אחורה'], ['pF', 'sf', 'צעד קדימה', 'צעד קדימה']]));
    var node = ctx.el('pw');
    function render() {
      var p = at(s);
      node.setAttribute('transform', 'translate(' + px(p[0]) + ' ' + py(p[1]) + ')');
      node.setAttribute('aria-label', 'ההולך, איקס ' + an(p[0]) + ', וואי ' + an(p[1]) + '; מד דרך ' + s + '; חץ ימינה או למטה מקדמים, שמאלה או למעלה מחזירים; Enter או רווח לבדיקה');
      box.querySelector('#pr').innerHTML = 'חיזוי: ' + m(pred) + ' · מד דרך: ' + m(s) + ' · ההולך ב־' + m(pair(p[0], p[1]));
      ctx.caption('אורך מסלול הוא סכום אורכי כל הקטעים, לא רק הקצוות.');
    }
    function step(d) { if (!done) { s = clamp(s + d, 0, TOTAL); render(); } }
    function setPred(d) { if (!done) { pred = clamp(pred + d, 0, 30); render(); } }
    function check() {
      if (done) return;
      if (pred !== TOTAL) {
        ctx.note(pred < TOTAL ? 'אורך המסלול הוא סכום כל הקטעים, כולל הפינות. חשב כל קטע בנפרד: ' + m('1 − (−3)') + ', ' + m('1 − (−4)') + ' ו־' + m('1 − (−2)') + '.'
          : 'ספרת נקודות במקום רווחים. מרחק הוא מספר הרווחים בין הנקודות; נקודת ההתחלה אינה נספרת.');
        ctx.sfx('error'); return;
      }
      if (s !== TOTAL) { ctx.note('החיזוי נכון. עכשיו הוביל את ההולך לאורך המסלול עד D, ובדוק שהמד מראה ' + m(12) + '.'); ctx.sfx('error'); return; }
      done = true;
      ctx.note('נכון: ' + m('AB = 1 − (−3) = 4') + ', ' + m('BC = 1 − (−4) = 5') + ', ' + m('CD = 1 − (−2) = 3') + ', ובסך הכול ' + m('4 + 5 + 3 = 12') + '.', 'good');
      ctx.solved(); ctx.sfx('correct');
    }
    box.querySelectorAll('[data-k]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-k');
        if (k === 'pm') setPred(-1); else if (k === 'pp') setPred(1); else step(k === 'sf' ? 1 : -1);
      });
    });
    node.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); }
    });
    ctx.drag(node, {
      move: function (a, b) {
        var best = 0, bd = 1e9, k, p, d;
        for (k = 0; k <= TOTAL; k++) { p = at(k); d = Math.pow(px(p[0]) - a, 2) + Math.pow(py(p[1]) - b, 2); if (d < bd) { bd = d; best = k; } }
        if (!done) { s = best; render(); }
      },
      end: check
    });
    ctx.button('בדוק חיזוי ומיקום', check, { id: 'pCheck', target: 'pCheck' });
    render();
    ctx.note('חשב כל קטע, קבע חיזוי בכפתורי החיזוי, ואז גרור את ההולך, או לחץ על צעד קדימה וצעד אחורה. במקלדת: Tab אל ההולך, חיצים להזזה, Enter או רווח לבדיקה.');
  }
  var steps = [
    {
      mode: 'intro', tA: 'מרחקים, היקף ושטח עם אליהו',
      sub: 'מרחק בין נקודות על אותו קו, אורך מסלול, והיקף ושטח של מלבן על מערכת הצירים.',
      tip: 'שלום, אני אליהו. נחשב אורכים על הרשת לפי הפרשי שיעורים, גם כשאחד השיעורים שלילי.',
      emoji: '▦', eq: m('4 − (−7) = 11'),
      note: 'כל רווח ברשת הוא יחידה אחת. בכל סצנה אפשר לגרור, ללחוץ על כפתורי החיצים, או להשתמש במקלדת.',
      cue: 'מוכנים למדוד?', btn: 'נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מרחק על קו אופקי ואנכי',
      sub: 'שני סבבים: הזז את B עד ש־AB הוא 7, ואז את D עד ש־CD הוא 6. גרירה, כפתורים או חיצים.',
      tip: 'על קו אופקי לשתי הנקודות אותו y, והמרחק הוא הפרש ה־x: הגדול פחות הקטן.',
      aspect: [W, H], alt: 'רשת עם A במינוס ארבע שתיים וקו אופקי שעליו B נייד; בסבב השני C בשלוש מינוס ארבע וקו אנכי שעליו D נייד.',
      cue: 'מצא את המרחק הנדרש בכל סבב', cueDone: 'שני המרחקים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'gCheck', text: 'חשב ' + m('x − (−4)') + ' והזז עד שיתקבל 7.' }, setup: s1
    },
    {
      mode: 'quiz', tA: 'מרחק על קו אופקי',
      sub: 'מהו המרחק בין הנקודות ' + m('(−7, 2)') + ' ו־' + m('(4, 2)') + '?',
      tip: 'ל־y אותו ערך, לכן מחסרים את שיעורי ה־x: הגדול פחות הקטן.', btn: 'המשך ←',
      win: 'נכון. ' + m('4 − (−7) = 4 + 7 = 11') + '.', wrongSay: 'מרחק על קו אופקי הוא הפרש שיעורי x, לא סכומם.',
      opts: [
        { t: m('3'), f: 'חיברת את השיעורים (' + m('−7 + 4 = −3') + ') במקום לחסר. מרחק הוא הפרש: ' + m('4 − (−7) = 11') + '.' },
        { t: m('12'), f: 'ספרת נקודות במקום רווחים. מרחק הוא מספר הרווחים בין הנקודות: 11.' },
        { t: m('11'), c: true, f: m('4 − (−7) = 4 + 7 = 11') + '.' },
        { t: m('7'), f: 'לקחת רק את הגודל של השיעור השלילי. צריך גם את 4: ' + m('7 + 4 = 11') + '.' }
      ],
      hints: ['ל־y אותו ערך, אז המרחק תלוי רק בשיעורי x.', 'חסר את הקטן מהגדול: ' + m('4 − (−7)') + '.']
    },
    {
      mode: 'scene', tA: 'הקודקוד החסר של המלבן',
      sub: 'הזז את S כך ש־PQRS יהיה מלבן שצלעותיו מקבילות לצירים. גרירה, כפתורים או חיצים; Enter או רווח לבדיקה.',
      tip: 'ל־S צריך את ה־x של P ואת ה־y של R. אחר כך נקרא רוחב וגובה מהפרשי שיעורים.',
      aspect: [W, H], alt: 'רשת עם P במינוס שלוש מינוס שתיים, Q בשתיים מינוס שתיים ו־R בשתיים אחת; הנקודה הניידת S משלימה מלבן.',
      cue: 'השלם את המלבן ובדוק', cueDone: 'המלבן הושלם. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'gCheck', text: 'S צריכה x כמו של P ו־y כמו של R.' }, setup: s2
    },
    {
      mode: 'quiz', tA: 'אורך קטע אנכי',
      sub: 'מהו אורך הקטע בין ' + m('(−2, −5)') + ' ל־' + m('(−2, 3)') + '?',
      tip: 'ל־x אותו ערך, לכן מחסרים את שיעורי ה־y. אורך אינו שלילי.', btn: 'המשך ←',
      win: 'נכון. ' + m('3 − (−5) = 3 + 5 = 8') + '.', wrongSay: 'מחסרים את שיעורי y, ואת הקטן מהגדול.',
      opts: [
        { t: m('2'), f: 'חיברת את שיעורי y: ' + m('−5 + 3 = −2') + '. צריך להחסיר.' },
        { t: m('−8'), f: 'חיסרת בסדר הפוך. אורך אינו שלילי; חסר את הקטן מהגדול.' },
        { t: m('9'), f: 'ספרת נקודות במקום רווחים. המרחק הוא 8.' },
        { t: m('8'), c: true, f: m('3 − (−5) = 8') + '.' }
      ],
      hints: ['ל־x אותו ערך, לכן הקטע אנכי.', 'חשב ' + m('3 − (−5)') + '.']
    },
    {
      mode: 'scene', tA: 'אורך מסלול',
      sub: 'חשב את אורך כל קטע, קבע חיזוי, והוביל את ההולך מ־A עד D. גרירה, כפתורים או חיצים.',
      tip: 'אורך המסלול הוא סכום כל הקטעים שהולכים בהם, כולל הפינות.',
      aspect: [W, H], alt: 'מסלול על הרשת מ־A במינוס ארבע מינוס שלוש ל־B במינוס ארבע אחת, ל־C באחת אחת ול־D באחת מינוס שתיים; הולך נע על המסלול.',
      cue: 'קבע חיזוי והוביל את ההולך עד D', cueDone: 'אורך המסלול נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'pCheck', text: 'חשב כל קטע בנפרד וחבר.' }, setup: pathScene
    },
    {
      mode: 'quiz', tA: 'היקף מלבן',
      sub: 'מלבן קודקודיו ' + m('(−3, −1), (4, −1), (4, 3), (−3, 3)') + '. מהו היקפו?',
      tip: 'רוחב וגובה מהפרשי שיעורים. היקף הוא סכום ארבע הצלעות.', btn: 'המשך ←',
      win: 'נכון. ' + m('2 × (7 + 4) = 22') + '.', wrongSay: 'היקף הוא סכום ארבע הצלעות, לא מכפלה.',
      opts: [
        { t: m('28'), f: 'זה השטח ' + m('7 × 4 = 28') + ', לא ההיקף.' },
        { t: m('11'), f: 'זה רוחב + גובה בלבד (' + m('7 + 4') + '). ההיקף הוא פעמיים זה.' },
        { t: m('6'), f: 'חיברת שיעורים במקום לחסר: ' + m('2 × (1 + 2) = 6') + '. הרוחב הוא ' + m('4 − (−3) = 7') + '.' },
        { t: m('22'), c: true, f: 'רוחב ' + m('4 − (−3) = 7') + ', גובה ' + m('3 − (−1) = 4') + ', היקף ' + m('2 × (7 + 4) = 22') + '.' }
      ],
      hints: ['חשב רוחב וגובה לפי הפרש שיעורים.', 'היקף: פעמיים סכום הרוחב והגובה, ' + m('2 × (7 + 4)') + '.']
    },
    {
      mode: 'quiz', tA: 'אורך מסלול מרובה קטעים',
      sub: 'מסלול ' + m('A(−2, −3) → B(−2, 2) → C(4, 2) → D(4, −2)') + '. מה אורכו?',
      tip: 'חשב כל קטע בנפרד וחבר את שלושת האורכים.', btn: 'המשך ←',
      win: 'נכון. ' + m('5 + 6 + 4 = 15') + '.', wrongSay: 'אורך מסלול הוא סכום כל הקטעים.',
      opts: [
        { t: m('11'), f: 'חישבת רק את AB ואת BC (' + m('5 + 6') + ') ושכחת את CD.' },
        { t: m('15'), c: true, f: m('AB = 2 − (−3) = 5') + ', ' + m('BC = 4 − (−2) = 6') + ', ' + m('CD = 2 − (−2) = 4') + '; ' + m('5 + 6 + 4 = 15') + '.' },
        { t: m('18'), f: 'ספרת נקודות במקום רווחים בכל קטע (' + m('6 + 7 + 5') + ').' },
        { t: m('7'), f: 'חישבת רק את ההפרש בין ההתחלה לסוף. אורך מסלול הוא סכום כל הקטעים.' }
      ],
      hints: ['AB אנכי, BC אופקי ו־CD אנכי.', 'חשב ' + m('2 − (−3)') + ', ' + m('4 − (−2)') + ' ו־' + m('2 − (−2)') + '.']
    },
    {
      mode: 'scene', tA: 'מלבן ששטחו 20',
      sub: 'הזז את T כך שהמלבן בין P ל־T יהיה בשטח 20 ובדוק. שים לב להיקף שמתעדכן. גרירה, כפתורים או חיצים.',
      tip: 'רוחב ' + m('x − (−3)') + ' וגובה ' + m('y − (−2)') + '; השטח הוא המכפלה.',
      aspect: [W, H], alt: 'קודקוד P קבוע במינוס שלוש מינוס שתיים וקודקוד נגדי T נייד; מלבן נבנה ביניהם, עם רוחב, גובה, היקף ושטח.',
      cue: 'מצא מלבן ששטחו 20', cueDone: 'מצאת מלבן ששטחו 20. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'gCheck', text: 'מצא רוחב וגובה שמכפלתם 20.' }, setup: s4
    },
    {
      mode: 'quiz', tA: 'שטח מלבן לפי קודקודים',
      sub: 'מלבן קודקודיו ' + m('(−5, −2), (1, −2), (1, 2), (−5, 2)') + '. מהו שטחו?',
      tip: 'רוחב וגובה מהפרשי שיעורים, ואז מכפלה.', btn: 'לסיכום ←',
      win: 'נכון. ' + m('6 × 4 = 24') + '.', wrongSay: 'שטח הוא רוחב × גובה.',
      opts: [
        { t: m('20'), f: 'זה ההיקף ' + m('2 × (6 + 4)') + ', לא השטח.' },
        { t: m('10'), f: 'זה סכום הרוחב והגובה, ' + m('6 + 4') + ', לא מכפלה.' },
        { t: m('16'), f: 'חיברת שיעורי x (' + m('−5 + 1 = −4') + ') במקום לחסר: ' + m('1 − (−5) = 6') + '.' },
        { t: m('24'), c: true, f: 'רוחב ' + m('1 − (−5) = 6') + ', גובה ' + m('2 − (−2) = 4') + ', שטח ' + m('6 × 4 = 24') + '.' }
      ],
      hints: ['חשב רוחב וגובה לפי הפרש שיעורים.', 'שטח: רוחב כפול גובה.']
    },
    {
      mode: 'finish', tA: 'מדדת במערכת הצירים',
      sub: 'הפרשי שיעורים נותנים מרחק, אורך מסלול, היקף ושטח.',
      tip: 'כל הכבוד! תמיד חסרים את הקטן מהגדול, ובשלילי מחסרים כך: ' + m('5 − (−2) = 7') + '.',
      cue: 'אפשר לשחק שוב', btn: 'משחק חדש ↻', finalLead: 'הכללים:',
      formula: 'קו אופקי: הפרש שיעורי x. קו אנכי: הפרש שיעורי y. הגדול פחות הקטן: ' + m('5 − (−2) = 7')
        + '. אורך מסלול הוא סכום כל הקטעים. מלבן: היקף ' + '2 × (רוחב + גובה)' + ', שטח ' + 'רוחב × גובה' + '.'
    }
  ];
  window.NoamGame.boot({
    slug: 'coordinate-plane-applications-grade7', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'מרחק בין נקודות על קו אופקי', math: '4 − (−7) = 11' },
      { step: 4, name: 'אורך קטע אנכי', math: '3 − (−5) = 8' },
      { step: 6, name: 'היקף מלבן לפי קודקודים', math: '2 × (7 + 4) = 22' },
      { step: 7, name: 'אורך מסלול מרובה קטעים', math: '5 + 6 + 4 = 15' },
      { step: 9, name: 'שטח מלבן לפי קודקודים', math: '6 × 4 = 24' }
    ]
  });
}());
