/**
 * משולשים מיוחדים (כיתה ז׳) — an engine game.
 *
 * Isosceles: equal base angles, base = (180 − apex) ÷ 2. Equilateral: three
 * angles of 60. Right: the two acute angles add to 90. Missing leg from the
 * perimeter.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, CA = PAL.dark, CB = '#c2410c', GOOD = PAL.good;
  var DEG = Math.PI / 180;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function setAttrs(el, o) { Object.keys(o).forEach(function (k) { el.setAttribute(k, o[k]); }); }
  function txt(id, fill) {
    return '<text id="' + id + '" x="0" y="0" direction="ltr" font-family="Secular One, sans-serif" font-size="16" font-weight="700" fill="'
      + fill + '" text-anchor="middle"></text>';
  }
  function put(el, x, y, t) { el.textContent = t; setAttrs(el, { x: r1(clamp(x, 26, 376)), y: r1(y) }); }

  /* geometry: returns the three points, label spots, handle point and tick pairs */
  function geomIso(v) {
    var h = v / 2 * DEG, L = 170, P = { x: 201, y: 40 };
    var B1 = { x: P.x - L * Math.sin(h), y: P.y + L * Math.cos(h) };
    var B2 = { x: P.x + L * Math.sin(h), y: B1.y };
    var b = (180 - v) / 2;
    return {
      p: [P, B1, B2], hp: P, ticks: [[P, B1], [P, B2]],
      lab: [{ x: 201, y: 22, t: 'A = ' + v + '°' }, { x: B1.x + 4, y: B1.y + 24, t: b + '°' }, { x: B2.x - 4, y: B2.y + 24, t: b + '°' }]
    };
  }
  function geomRight(v) {
    var H = 220, A = { x: 40, y: 232 };
    var C = { x: A.x + H * Math.cos(v * DEG), y: A.y };
    var B = { x: C.x, y: A.y - H * Math.sin(v * DEG) };
    return {
      p: [A, B, C], hp: B, ticks: v === 45 ? [[A, C], [B, C]] : null, C: C,
      lab: [{ x: A.x + 52, y: A.y + 16, t: 'α = ' + v + '°' }, { x: B.x + 40, y: B.y + 6, t: 'β = ' + (90 - v) + '°' }, { x: C.x + 26, y: C.y - 8, t: '90°' }]
    };
  }

  /** One drag / buttons / keyboard angle scene. cfg.note(v) builds the message; cfg.done(api) runs when all targets are checked. */
  function angScene(cfg) {
    return function (ctx) {
      var right = cfg.kind === 'right';
      var geom = right ? geomRight : geomIso;
      var v = cfg.start, seen = {}, all = false, choiceDone = false;
      var col = right ? CB : CA;
      ctx.draw('<polygon id="poly" fill="' + PAL.soft + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<path id="k1" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/><path id="k2" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>'
        + '<path id="sq" fill="none" stroke="' + INK + '" stroke-width="2"/>'
        + txt('t1', col) + txt('t2', col) + txt('t3', right ? INK : col)
        + '<g id="hd" tabindex="0" role="slider" aria-label="' + cfg.hLabel + '" aria-valuemin="' + cfg.min + '" aria-valuemax="' + cfg.max
        + '" aria-valuenow="' + v + '" style="cursor:grab"><circle r="32" fill="transparent"/><circle r="10" fill="#fff" stroke="' + col + '" stroke-width="4.5"/></g>');
      var deltas = [-cfg.step, cfg.step];
      var box = ctx.extra('<div class="stepper" dir="ltr" style="align-self:stretch;gap:8px"><div class="unit" dir="ltr" style="gap:6px;padding:6px 6px">'
        + deltas.map(function (d) {
          return '<button type="button" data-delta="' + d + '" style="min-width:44px;min-height:44px" aria-label="' + (d < 0 ? 'הקטן' : 'הגדל') + ' את ' + cfg.what + ' ב־' + cfg.step + ' מעלות">' + (d < 0 ? '−' : '+') + cfg.step + '</button>';
        }).join('<bdi class="var math" dir="ltr" data-val style="min-width:56px" aria-live="polite"></bdi>')
        + '</div></div>');
      ctx.register('controls', box);
      var hd = ctx.el('hd');
      function render() {
        var g = geom(v);
        setAttrs(ctx.el('poly'), { points: g.p.map(function (q) { return r1(q.x) + ',' + r1(q.y); }).join(' ') });
        [1, 2, 3].forEach(function (i) { put(ctx.el('t' + i), g.lab[i - 1].x, g.lab[i - 1].y, g.lab[i - 1].t); });
        ['k1', 'k2'].forEach(function (id, i) {
          var d = '';
          if (g.ticks) {
            var a = g.ticks[i][0], b = g.ticks[i][1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L * 8, ny = dx / L * 8;
            d = 'M' + r1(mx - nx) + ' ' + r1(my - ny) + ' L' + r1(mx + nx) + ' ' + r1(my + ny);
          }
          ctx.el(id).setAttribute('d', d);
        });
        ctx.el('sq').setAttribute('d', right ? 'M' + r1(g.C.x - 16) + ' ' + r1(g.C.y) + ' v-16 h16' : '');
        hd.setAttribute('transform', 'translate(' + r1(g.hp.x) + ' ' + r1(g.hp.y) + ')');
        setAttrs(hd, { 'aria-valuenow': v, 'aria-valuetext': v + ' מעלות' });
        box.querySelector('[data-val]').textContent = v + '°';
        ctx.caption(cfg.cap(v));
      }
      function setV(n, quiet) {
        n = clamp(Math.round(n / cfg.step) * cfg.step, cfg.min, cfg.max);
        if (n === v) return;
        v = n;
        ctx.sfx('tick');
        render();
        if (!quiet) ctx.note(cfg.note(v));
      }
      function check() {
        if (cfg.targets.indexOf(v) < 0) {
          ctx.sfx('error');
          ctx.note(cfg.miss(v));
          return;
        }
        if (!seen[v]) { seen[v] = true; ctx.sfx('correct'); ctx.burst(10); }
        ctx.note(cfg.hit(v), 'good');
        all = cfg.targets.every(function (t) { return seen[t]; });
        if (all && !cfg.choices) ctx.solved();
        else if (all) ctx.note(cfg.hit(v) + ' ' + cfg.ask, 'good');
      }
      box.querySelectorAll('[data-delta]').forEach(function (bt) {
        bt.addEventListener('click', function () { setV(v + Number(bt.getAttribute('data-delta'))); });
      });
      hd.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); setV(v + cfg.step); }
        else if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); setV(v - cfg.step); }
        else if (k === 'Home') { e.preventDefault(); setV(cfg.min); }
        else if (k === 'End') { e.preventDefault(); setV(cfg.max); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); check(); }
      });
      ctx.drag(ctx.svg, {
        move: function (x, y) {
          if (right) setV(Math.atan2(232 - y, x - 40) / DEG, false);
          else setV(cfg.min + (y - 30) / 170 * (cfg.max - cfg.min), false);
        }
      });
      ctx.button('בדוק', check, { id: 'chk', target: 'check' });
      if (cfg.choices) {
        cfg.choices.forEach(function (c) {
          ctx.button(c.t, function () {
            if (!all) { ctx.sfx('error'); ctx.note(cfg.early); return; }
            if (c.ok) {
              ctx.sfx('correct'); ctx.note(c.f, 'good');
              if (!choiceDone) { choiceDone = true; ctx.burst(14); ctx.solved(); }
            } else { ctx.sfx('error'); ctx.note(c.f); }
          }, { ghost: true });
        });
      }
      render();
      ctx.note(cfg.note(v));
    };
  }

  var scene1 = angScene({
    kind: 'iso', min: 20, max: 140, step: 10, start: 80, targets: [40, 100], what: 'זווית הראש',
    hLabel: 'ידית זווית הראש A. חצים משנים ב־10 מעלות, אנטר בודק',
    cap: function (v) { return m('(180° − ' + v + '°) ÷ 2 = ' + (180 - v) / 2 + '°'); },
    note: function (v) { return 'זווית הראש ' + m('A = ' + v + '°') + ', ולכל זווית בסיס ' + m('β = ' + (180 - v) / 2 + '°') + '. הגע ל־' + m('40°') + ' ואחר כך ל־' + m('100°') + ' ולחץ "בדוק".'; },
    miss: function (v) { return 'הערך ' + m(v + '°') + ' אינו אחד היעדים. הגע ל־' + m('40°') + ' או ל־' + m('100°') + ' ולחץ שוב על "בדוק".'; },
    hit: function (v) { return 'נבדק ' + m('A = ' + v + '°') + ': ' + m('(180° − ' + v + '°) ÷ 2 = ' + (180 - v) / 2 + '°') + ' לכל זווית בסיס.'; }
  });
  var scene2 = angScene({
    kind: 'iso', min: 20, max: 140, step: 10, start: 100, targets: [60], what: 'זווית הראש',
    hLabel: 'ידית זווית הראש A. חצים משנים ב־10 מעלות, אנטר בודק',
    cap: function (v) { return 'שוק ' + m('6') + ' · בסיס ' + m(String(r1(12 * Math.sin(v / 2 * DEG)))); },
    note: function (v) { return 'הבסיס הוא ' + m(String(r1(12 * Math.sin(v / 2 * DEG)))) + ' והשוק ' + m('6') + '. הגע לזווית ראש שבה הבסיס שווה לשוק ולחץ "בדוק".'; },
    miss: function (v) { return 'כאן הבסיס ' + m(String(r1(12 * Math.sin(v / 2 * DEG)))) + ' והשוק ' + m('6') + ', עדיין לא שווים. המשך לחפש.'; },
    hit: function () { return 'הבסיס שווה לשוק, והזוויות הן ' + m('60° + 60° + 60° = 180°') + '. שלוש צלעות שוות, שלוש זוויות שוות.'; },
    ask: 'עכשיו: משולש עם זוויות ' + m('70°, 70°, 40°') + '. האם הוא שווה־צלעות?',
    early: 'קודם הגע לזווית ראש שבה הבסיס שווה לשוק ולחץ "בדוק".',
    choices: [
      { t: 'כן, שווה־צלעות', f: 'שתי זוויות שוות מראות ששתי הצלעות שמולן שוות. כדי שיהיה שווה־צלעות צריכה גם הזווית השלישית להיות ' + m('60°') + '. כאן היא ' + m('40°') + '.' },
      { t: 'לא, שווה־שוקיים בלבד', ok: true, f: 'נכון. ' + m('70° + 70° + 40° = 180°') + ': שתי זוויות שוות, ולכן שתי צלעות שוות, אבל הזווית ' + m('40°') + ' אינה ' + m('60°') + '.' }
    ]
  });
  var scene3 = angScene({
    kind: 'right', min: 10, max: 80, step: 5, start: 20, targets: [35, 45], what: 'הזווית α',
    hLabel: 'ידית הזווית החדה α. חצים משנים ב־5 מעלות, אנטר בודק',
    cap: function (v) { return m('α + β = ' + v + '° + ' + (90 - v) + '° = 90°'); },
    note: function (v) { return 'הזווית בקודקוד C ישרה. ' + m('α = ' + v + '°') + ', ולכן ' + m('β = 90° − ' + v + '° = ' + (90 - v) + '°') + '. הגע ל־' + m('35°') + ' ואחר כך ל־' + m('45°') + ', ולחץ "בדוק".'; },
    miss: function (v) { return 'הערך ' + m(v + '°') + ' אינו אחד היעדים. הגע ל־' + m('35°') + ' או ל־' + m('45°') + ' ולחץ "בדוק".'; },
    hit: function (v) { return 'נבדק ' + m('α = ' + v + '°') + ': ' + m('β = 90° − ' + v + '° = ' + (90 - v) + '°') + '.'; },
    ask: 'ב־' + m('45°') + ' שתי הזוויות החדות שוות. איזה משולש זה?',
    early: 'קודם בדוק את ' + m('35°') + ' ואת ' + m('45°') + ' בעזרת "בדוק".',
    choices: [
      { t: 'ישר־זווית בלבד', f: 'שתי הזוויות החדות ' + m('45°') + ' ו־' + m('45°') + ' שוות, ולכן שתי הצלעות שמולן שוות: המשולש גם שווה־שוקיים.' },
      { t: 'ישר־זווית וגם שווה־שוקיים', ok: true, f: 'נכון. ' + m('45° + 45° = 90°') + ', ויש זווית ישרה, ושתי זוויות שוות מראות ששתי צלעות שוות.' }
    ]
  });

  function q(tA, sub, tip, win, wrongSay, opts, hints, btn) {
    return { mode: 'quiz', tA: tA, sub: sub, tip: tip, btn: btn || 'המשך ←', win: win, wrongSay: wrongSay, opts: opts, hints: hints };
  }

  var steps = [
    {
      mode: 'intro', tA: 'משולשים מיוחדים', sub: 'שווה־שוקיים, שווה־צלעות וישר־זווית.',
      tip: 'שלום, אני אליהו. נגלה מה מיוחד בכל משולש, ואיך מוצאים זוויות חסרות.',
      emoji: '📐', eq: m('180°') + ' בכל משולש',
      note: 'בשווה־שוקיים זוויות הבסיס שוות. בשווה־צלעות כל הזוויות ' + m('60°') + '. בישר־זווית שתי החדות משלימות ל־' + m('90°') + '. אפשר לשחק בגרירה, בכפתורים או במקלדת.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'זוויות הבסיס', sub: 'שנה את זווית הראש בגרירה, בכפתורי הפלוס והמינוס, או בחיצים במקלדת, ואז לחץ "בדוק".',
      tip: 'זווית בסיס היא מה שנשאר מ־' + m('180°') + ' אחרי זווית הראש, חלקי שניים.',
      cue: 'בדוק זווית ראש של 40° ושל 100°', cueDone: 'ראית ששתי זוויות הבסיס שוות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 250], alt: 'משולש שווה־שוקיים עם ידית בקודקוד הראש וערכי הזוויות כתובים עליו', setup: scene1,
      nudge: { target: 'controls', text: 'שנה את זווית הראש בכפתורים ולחץ "בדוק".' }
    },
    q('זווית בסיס', 'במשולש שווה־שוקיים זווית הראש היא ' + m('40°') + '. מה גודל כל זווית בסיס?',
      'חסר את זווית הראש מ־' + m('180°') + ' ואז חלק לשניים.', 'נכון. זווית הראש יוצאת מהסכום והשאר מתחלק בשווה.',
      'מה נשאר לשתי זוויות הבסיס, ואיך מחלקים אותו?', [
        { t: m('70°'), c: true, f: 'נכון: ' + m('(180° − 40°) ÷ 2 = 70°') + '. בדיקה: ' + m('70° + 70° + 40° = 180°') + '.' },
        { t: m('140°'), f: m('140°') + ' הוא הסכום של שתי זוויות הבסיס. כל זווית היא חצי: ' + m('70°') + '.' },
        { t: m('50°'), f: 'חיסרת מ־' + m('90°') + ' במקום מ־' + m('180°') + '. במשולש רגיל הסכום הוא ' + m('180°') + '.' },
        { t: m('40°'), f: 'העתקת את זווית הראש. רק זוויות הבסיס שוות זו לזו.' }
      ], ['בשווה־שוקיים שתי זוויות הבסיס שוות.', 'קודם מחסרים את זווית הראש מ־' + m('180°') + ', ורק אז מחלקים.', m('180° − 40° = 140°') + ', ועכשיו ' + m('140° ÷ 2') + '.']),
    q('זווית הראש', 'במשולש שווה־שוקיים זווית בסיס היא ' + m('50°') + '. מהי זווית הראש?',
      'יש שתי זוויות בסיס שוות. חסר את שתיהן מ־' + m('180°') + '.', 'נכון. שתי זוויות בסיס, ומה שנשאר הוא הראש.',
      'כמה זוויות בסיס יש במשולש?', [
        { t: m('80°'), c: true, f: 'נכון: ' + m('180° − 50° − 50° = 80°') + '.' },
        { t: m('130°'), f: 'חיסרת רק זווית בסיס אחת. יש שתיים, ושתיהן נחסרות.' },
        { t: m('100°'), f: 'כפלת ' + m('50° · 2 = 100°') + ' ושכחת להחסיר מ־' + m('180°') + '. ' + m('100°') + ' הוא סכום זוויות הבסיס.' },
        { t: m('40°'), f: 'חיסרת ' + m('50°') + ' מ־' + m('90°') + '. כאן הסכום הוא ' + m('180°') + '.' }
      ], ['בשווה־שוקיים שתי זוויות בסיס שוות.', 'חבר את שתי זוויות הבסיס וחסר מ־' + m('180°') + '.', m('50° + 50° = 100°') + ', ועכשיו ' + m('180° − 100°') + '.']),
    {
      mode: 'scene', tA: 'מתי שווה־צלעות', sub: 'שנה את זווית הראש בגרירה, בכפתורים או בחיצים עד שהבסיס שווה לשוק, ואז ענה על השאלה.',
      tip: 'בשווה־צלעות שלוש הצלעות שוות וכל זווית ' + m('60°') + '.',
      cue: 'מצא בסיס שווה לשוק ובחר תשובה', cueDone: 'שווה־צלעות דורש שלוש זוויות של 60°. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 250], alt: 'משולש שווה־שוקיים עם שוק באורך 6 ובסיס משתנה, וידית בקודקוד הראש', setup: scene2,
      nudge: { target: 'controls', text: 'שנה את זווית הראש עד שהבסיס שווה לשוק, ולחץ "בדוק".' }
    },
    q('זווית בסיס 60°', 'במשולש שווה־שוקיים זווית בסיס היא ' + m('60°') + '. איזו טענה נכונה?',
      'חשב את זווית הראש ובדוק אם כל הזוויות שוות.', 'נכון. שלוש זוויות שוות מראות שלוש צלעות שוות.', 'חשב את זווית הראש: ' + m('180° − 60° − 60°') + '.', [
        { t: 'זווית הראש ' + m('60°') + ' והמשולש שווה־צלעות', c: true, f: 'נכון: ' + m('180° − 60° − 60° = 60°') + '. שלוש זוויות שוות, ולכן שלוש צלעות שוות.' },
        { t: 'זווית הראש ' + m('120°') + ' והמשולש קהה־זווית', f: m('120°') + ' הוא סכום שתי זוויות הבסיס. זווית הראש היא ' + m('180° − 120° = 60°') + '.' },
        { t: 'זווית הראש ' + m('30°') + ' והמשולש ישר־זווית', f: 'אין כאן זווית של ' + m('90°') + ', ו־' + m('30°') + ' אינה תוצאה של חישוב נכון.' },
        { t: 'המשולש שווה־שוקיים בלבד', f: 'כל שלוש הזוויות ' + m('60°') + ', ולכן כל הצלעות שוות. הוא שווה־צלעות.' }
      ], ['חשב את זווית הראש.', m('180° − 60° − 60°') + ' שווה כמה?', 'שלוש זוויות של ' + m('60°') + ' אומרות שלוש צלעות שוות.']),
    q('שתי זוויות שוות', 'במשולש שתי זוויות הן ' + m('70°') + ' ו־' + m('70°') + '. מהו המשולש?',
       'חשב את הזווית השלישית. מה אומרות שתי זוויות שוות?', 'נכון. שתי זוויות שוות, ולכן שתי צלעות שוות בלבד.', 'מצא קודם את הזווית השלישית.', [
        { t: 'שווה־שוקיים בלבד, הזווית השלישית ' + m('40°'), c: true, f: 'נכון: ' + m('180° − 140° = 40°') + '. שתי זוויות שוות ⇒ שתי צלעות שוות, לא שלוש.' },
        { t: 'שווה־צלעות', f: 'שווה־צלעות דורש שלוש זוויות של ' + m('60°') + '. כאן ' + m('70°, 70°, 40°') + '.' },
        { t: 'ישר־זווית', f: 'אין זווית של ' + m('90°') + '. ציור אינו הוכחה, רק זווית נתונה או מחושבת.' },
        { t: 'שונה־צלעות', f: 'שתי זוויות שוות מצביעות על שתי צלעות שוות, ולכן הוא אינו שונה־צלעות.' }
      ], ['חשב את הזווית השלישית מ־' + m('180°') + '.', m('70° + 70° = 140°') + ', ומה נשאר?', 'שתי זוויות שוות מראות ששתי הצלעות שמולן שוות.']),
    {
      mode: 'scene', tA: 'משולש ישר־זווית', sub: 'שנה את הזווית החדה α בגרירה, בכפתורים או בחיצים, בדוק ' + m('35°') + ' ו־' + m('45°') + ', ובחר שם.',
      tip: 'הזווית הישרה היא ' + m('90°') + ', ולכן שתי החדות משלימות ל־' + m('90°') + '.',
      cue: 'בדוק 35° ו־45° ובחר שם למשולש', cueDone: 'שתי החדות משלימות ל־90°. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [402, 250], alt: 'משולש ישר־זווית עם זווית ישרה בקודקוד C וידית בקודקוד העליון שמשנה את הזווית החדה', setup: scene3,
      nudge: { target: 'controls', text: 'שנה את α בכפתורים ולחץ "בדוק".' }
    },
    q('זווית חדה שנייה', 'במשולש ישר־זווית אחת מהזוויות החדות היא ' + m('35°') + '. מה הזווית החדה השנייה?',
      'הזווית הישרה כבר ' + m('90°') + '. מה משלים את ' + m('35°') + '?', 'נכון. שתי החדות משלימות ל־90°.', 'כמה נשאר מ־' + m('90°') + ' אחרי ' + m('35°') + '?', [
        { t: m('55°'), c: true, f: 'נכון: ' + m('90° − 35° = 55°') + '. בדיקה: ' + m('90° + 35° + 55° = 180°') + '.' },
        { t: m('145°'), f: 'חיסרת מ־' + m('180°') + ' ושכחת את הזווית הישרה. שתי החדות משלימות ל־' + m('90°') + '.' },
        { t: m('125°'), f: 'חיברת ' + m('90° + 35°') + ' במקום להחסיר. זווית חדה קטנה מ־' + m('90°') + '.' },
        { t: m('35°'), f: 'הנחת שהמשולש שווה־שוקיים. זה לא נתון.' }
      ], ['שתי הזוויות החדות משלימות ל־' + m('90°') + '.', 'חסר ' + m('35°') + ' מ־' + m('90°') + '.', m('90° − 35°') + ' שווה כמה?']),
    q('ישר־זווית ושווה־שוקיים', 'משולש ישר־זווית הוא גם שווה־שוקיים. מה גודל כל אחת מהזוויות החדות?',
       'שתי החדות שוות וביחד ' + m('90°') + '.', 'נכון. תשעים חלקי שניים.', 'שתי זוויות שוות שמשלימות ל־' + m('90°') + '.', [
        { t: m('45°'), c: true, f: 'נכון: ' + m('90° ÷ 2 = 45°') + '.' },
        { t: m('90°'), f: 'זו הזווית הישרה. הזוויות החדות קטנות ממנה.' },
        { t: m('60°'), f: 'זה ערך הזווית בשווה־צלעות. כאן שתי החדות יחד ' + m('90°') + '.' },
        { t: m('30°'), f: m('30° + 30° + 90° = 150°') + ', לא ' + m('180°') + '.' }
      ], ['שתי החדות שוות זו לזו.', 'סכומן ' + m('90°') + '.', m('90° ÷ 2') + '.']),
    q('צלע חסרה מההיקף', 'במשולש שווה־שוקיים הבסיס ' + m('8') + ' ס״מ וההיקף ' + m('30') + ' ס״מ. מה אורך כל שוק?',
      'חסר את הבסיס מההיקף. מה נשאר, ואיך מחלקים?', 'נכון. מה שנשאר אחרי הבסיס מתחלק בין שתי השוקיים.', 'השוקיים שוות. כמה נשאר להן יחד?', [
        { t: '11 ס״מ', c: true, f: 'נכון: ' + m('(30 − 8) ÷ 2 = 11') + '. בדיקה: ' + m('11 + 11 + 8 = 30') + '.' },
        { t: '22 ס״מ', f: m('22') + ' הוא סכום שתי השוקיים. כל שוק היא חצי ממנו.' },
        { t: '15 ס״מ', f: 'חילקת את ההיקף ב־' + m('2') + ' בלי להחסיר את הבסיס.' },
        { t: '14 ס״מ', f: 'חיסרת ' + m('30 − 16') + ' כאילו הבסיס מופיע פעמיים. הוא מופיע פעם אחת.' }
      ], ['ההיקף הוא סכום שלוש הצלעות.', 'חסר את הבסיס מההיקף.', m('30 − 8 = 22') + ', ועכשיו חלק לשניים.'], 'לסיכום ←'),
    {
      mode: 'finish', tA: 'סיימת את המשולשים המיוחדים', sub: 'שווה־שוקיים, שווה־צלעות וישר־זווית.',
      tip: 'כל הכבוד. כשיש שתי צלעות שוות או זווית ישרה, יש הרבה מה לחשב.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'בשווה־שוקיים זוויות הבסיס שוות, בשווה־צלעות כל זווית ' + m('60°') + ', ובישר־זווית שתי החדות משלימות ל־' + m('90°') + ':',
      formula: m('(180° − A) ÷ 2 = β') + ' · ' + m('60° + 60° + 60° = 180°') + ' · ' + m('α + β = 90°')
    }
  ];

  window.NoamGame.boot({
    slug: 'meshulashim-meyuchadim-grade7',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'זווית בסיס בשווה־שוקיים', math: '(180° − 40°) ÷ 2' },
      { step: 3, name: 'זווית ראש בשווה־שוקיים', math: '180° − 50° − 50°' },
      { step: 5, name: 'מתי משולש שווה־צלעות', math: '180° − 60° − 60°' },
      { step: 6, name: 'שתי זוויות שוות', math: '180° − 70° − 70°' },
      { step: 8, name: 'חדות משלימות ל־90', math: '90° − 35°' },
      { step: 9, name: 'ישר־זווית ושווה־שוקיים', math: '90° ÷ 2' },
      { step: 10, name: 'צלע חסרה מההיקף', math: '(30 − 8) ÷ 2' }
    ]
  });
}());
