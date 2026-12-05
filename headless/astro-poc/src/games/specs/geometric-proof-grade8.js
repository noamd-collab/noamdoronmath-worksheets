/**
 * בונים הוכחה עם אליהו — נתון, נימוק, מסקנה; כיתה ח׳, הוכחה גאומטרית.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = '#f59e0b', GOOD = '#1d7a46', BAD = '#b91c1c';
  var W = 402, H = 300;
  var BTN = 'min-width:44px;min-height:44px;padding:8px 12px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;'
    + 'border:2px solid ' + LINE + ';background:#fff;color:' + INK + ';';

  function bdi(t) { return '<bdi dir="ltr">' + t + '</bdi>'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function svgText(x, y, text, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16)
      + '" font-weight="700" fill="' + (colour || INK) + '" text-anchor="middle">' + text + '</text>';
  }
  function tick(ax, ay, bx, by, n) {
    var dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len, nx = -uy * 8, ny = ux * 8, out = '';
    for (var k = 0; k < n; k++) {
      var mx = (ax + bx) / 2 + ux * (k * 7 - (n - 1) * 3.5), my = (ay + by) / 2 + uy * (k * 7 - (n - 1) * 3.5);
      out += '<line x1="' + (mx - nx) + '" y1="' + (my - ny) + '" x2="' + (mx + nx) + '" y2="' + (my + ny)
        + '" stroke="' + MAIN + '" stroke-width="3.5" stroke-linecap="round"/>';
    }
    return out;
  }
  function triangle(ctx) {
    ctx.draw('<polygon points="201,50 80,250 322,250" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line x1="201" y1="50" x2="201" y2="250" stroke="' + MAIN + '" stroke-width="3" stroke-dasharray="8 5"/>'
      + tick(201, 50, 80, 250, 1) + tick(201, 50, 322, 250, 1) + tick(80, 250, 201, 250, 2) + tick(201, 250, 322, 250, 2)
      + svgText(201, 38, 'A', 17) + svgText(64, 268, 'B', 17) + svgText(338, 268, 'C', 17) + svgText(201, 272, 'D', 16, MAIN));
  }

  /* סצנה 1: ממיינים ארבעה כרטיסים לשלוש קופסאות */
  var BOXES = ['נתון', 'נימוק', 'להוכיח'];
  var CARDS = [
    { t: 'AB = AC', box: 0, f: [null,
      'השרטוט אינו בקנה מידה, ולכן שוויון צלעות לא נראה מעצמו. הוא נאמר בשאלה, כלומר נתון.',
      'זה הנתון שממנו מתחילים, לא מה שצריך להוכיח.'] },
    { t: 'D אמצע BC', box: 0, f: [null,
      'לא ניתן לראות באמצע בעין. המשפט נאמר בשאלה, ולכן הוא נתון.',
      'האמצע נתון. מה שמוכיחים הוא שוויון זוויות הבסיס.'] },
    { t: 'AD משותפת', box: 1, f: [
      'לא נאמר בשאלה ש־AD שווה לעצמה. היא שייכת לשני המשולשים, וזה נימוק ולא נתון.',
      null,
      'AD = AD נכון תמיד, ואין מה להוכיח. זה נימוק.'] },
    { t: '∠B = ∠C', box: 2, f: [
      'זו המסקנה. אם תשתמש בה כנתון, ההוכחה מעגלית ועדיין לא הוכח דבר.',
      'לא רואים בשרטוט ששתי זוויות שוות. זה בדיוק מה שנותר להוכיח.',
      null] }
  ];

  function sortScene(ctx) {
    triangle(ctx);
    var loc = [-1, -1, -1, -1], pend = [0, 0, 0, 0];
    var box = ctx.extra('');
    box.hidden = false;
    function place(i, b) {
      var c = CARDS[i];
      if (loc[i] >= 0) return;
      if (b === c.box) {
        loc[i] = b; ctx.sfx('correct');
        ctx.note(m(c.t) + ' בקופסה ' + BOXES[b] + '. נכון.', 'good');
        render();
        if (loc.every(function (v) { return v >= 0; })) { ctx.burst(14); ctx.solved(); ctx.note('כל הכרטיסים במקום: נתונים, נימוק ומסקנה להוכחה.', 'good'); }
      } else {
        pend[i] = 0; ctx.sfx('error'); ctx.note(c.f[b]); render();
      }
    }
    function render() {
      var h = '<div style="display:grid;gap:6px;margin-bottom:8px">';
      BOXES.forEach(function (name, b) {
        h += '<div data-box="' + b + '" style="min-height:48px;border:2px dashed ' + LINE + ';border-radius:12px;padding:6px 8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">'
          + '<b style="min-width:64px">' + name + '</b>';
        CARDS.forEach(function (c, i) { if (loc[i] === b) h += '<span style="padding:6px 10px;border-radius:10px;background:#e9f9ef;color:' + GOOD + ';font-weight:700">' + bdi(c.t) + '</span>'; });
        h += '</div>';
      });
      h += '</div><div style="display:grid;gap:8px">';
      CARDS.forEach(function (c, i) {
        if (loc[i] >= 0) return;
        h += '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">'
          + '<button type="button" data-chip="' + i + '" aria-label="כרטיס ' + c.t + '. חיצים בוחרים קופסה, Enter מניח את הכרטיס" style="' + BTN + 'background:' + SOFT + ';touch-action:none;cursor:grab">'
          + bdi(c.t) + ' <small data-tgt="' + i + '">יעד: ' + BOXES[pend[i]] + '</small></button>';
        BOXES.forEach(function (name, b) {
          h += '<button type="button" data-put="' + i + ',' + b + '" aria-label="הנח ' + c.t + ' בקופסה ' + name + '" style="' + BTN + '">' + name + '</button>';
        });
        h += '</div>';
      });
      box.innerHTML = h + '</div>';
      box.querySelectorAll('[data-put]').forEach(function (bt) {
        bt.addEventListener('click', function () { var p = bt.getAttribute('data-put').split(','); place(Number(p[0]), Number(p[1])); });
      });
      box.querySelectorAll('[data-chip]').forEach(function (chip) {
        var i = Number(chip.getAttribute('data-chip')), sx = 0, sy = 0, down = false, moved = false;
        chip.addEventListener('keydown', function (e) {
          var d = (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : 0;
          if (!d) return;
          e.preventDefault(); pend[i] = (pend[i] + d + 3) % 3;
          chip.querySelector('[data-tgt]').textContent = 'יעד: ' + BOXES[pend[i]];
        });
        chip.addEventListener('click', function () { if (moved) { moved = false; return; } place(i, pend[i]); });
        chip.addEventListener('pointerdown', function (e) { down = true; moved = false; sx = e.clientX; sy = e.clientY; try { chip.setPointerCapture(e.pointerId); } catch (x) { down = true; } });
        chip.addEventListener('pointermove', function (e) {
          if (!down) return;
          var dx = e.clientX - sx, dy = e.clientY - sy;
          if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
          if (moved) chip.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        });
        chip.addEventListener('pointerup', function (e) {
          if (!down) return; down = false;
          chip.style.transform = '';
          if (!moved) return;
          var hit = document.elementsFromPoint(e.clientX, e.clientY).filter(function (n) { return n.hasAttribute && n.hasAttribute('data-box'); })[0];
          if (hit) place(i, Number(hit.getAttribute('data-box')));
        });
      });
    }
    ctx.register('sortBox', box);
    ctx.note('נתון: ' + m('AB = AC') + '. להוכיח: ' + m('∠B = ∠C') + '. מיינו כל כרטיס לקופסה.');
    render();
  }

  /* סצנה 2: טבלת טענה ונימוק */
  var ROWS = [
    { claim: 'AB = AC', ok: 0, o: [['נתון'], ['צלע משותפת', 'צלע משותפת שייכת לשני המשולשים, ו־AB שייכת רק למשולש אחד.'],
      ['נראה שווה בשרטוט', 'מראה אינו נימוק. השרטוט אינו בקנה מידה.'], ['זוויות מתאימות', 'עוד לא הוכחנו חפיפה, ולכן אי אפשר להשתמש בזוויות מתאימות.']] },
    { claim: 'BD = DC', ok: 1, o: [['צלע משותפת', 'BD ו־DC הן שתי צלעות שונות, ולא אותו קטע.'], ['נתון: D אמצע BC'],
      ['זוויות קודקודיות', 'זוויות קודקודיות עוסקות בזוויות ולא באורכי קטעים.'], ['נראה שווה בשרטוט', 'מראה אינו נימוק. הנימוק הוא שנתון ש־D אמצע BC.']] },
    { claim: 'AD = AD', ok: 2, o: [['נתון', 'לא נתון, ואין לו מקור בשאלה.'], ['D אמצע AD', 'D אמצע BC ולא אמצע AD.'],
      ['צלע משותפת'], ['נראה שווה בשרטוט', 'מראה אינו נימוק. אותו קטע שייך לשני המשולשים.']] },
    { claim: 'ΔABD ≅ ΔACD', ok: 3, o: [['צ.ז.צ', 'אין נתון על זווית בין הצלעות, ולכן אי אפשר להשתמש בצ.ז.צ.'], ['זוויות קודקודיות', 'זוויות קודקודיות אינן משפט חפיפה.'],
      ['נתון', 'חפיפת המשולשים אינה נתונה. היא הצעד שמוכיחים כאן.'], ['צ.צ.צ']] },
    { claim: '∠B = ∠C', ok: 0, o: [['זוויות מתאימות במשולשים חופפים'], ['זוויות קודקודיות', 'אין כאן שני ישרים נחתכים.'],
      ['סכום זוויות במשולש 180°', 'הסכום מסכם קשר, ואינו מראה ששתי זוויות שוות.'], ['נתון', 'זה מה שצריך להוכיח, ולכן אי אפשר לקחת אותו כנתון.']] }
  ];

  function tableScene(ctx) {
    triangle(ctx);
    var row = 0;
    var box = ctx.extra('');
    box.hidden = false;
    function render() {
      var h = '<table style="width:100%;border-collapse:collapse;margin-bottom:8px"><tr><th>טענה</th><th>נימוק</th></tr>';
      ROWS.forEach(function (r, i) {
        var cur = i === row;
        h += '<tr style="' + (cur ? 'background:' + SOFT + ';' : '') + '"><td style="padding:6px;border:1px solid ' + LINE + '">' + bdi(r.claim) + '</td>'
          + '<td style="padding:6px;border:1px solid ' + LINE + ';color:' + GOOD + ';font-weight:700">' + (i < row ? r.o[r.ok][0] : (cur ? '?' : '')) + '</td></tr>';
      });
      h += '</table>';
      if (row < ROWS.length) {
        h += '<div role="group" aria-label="נימוקים לטענה ' + ROWS[row].claim + '" data-bank style="display:grid;gap:6px">';
        ROWS[row].o.forEach(function (o, k) { h += '<button type="button" data-k="' + k + '" style="' + BTN + '">' + o[0] + '</button>'; });
        h += '</div>';
      }
      box.innerHTML = h;
      var bs = [].slice.call(box.querySelectorAll('[data-k]'));
      bs.forEach(function (bt, k) {
        bt.addEventListener('click', function () { choose(k); });
        bt.addEventListener('keydown', function (e) {
          var d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
          if (!d) return;
          e.preventDefault(); bs[(k + d + bs.length) % bs.length].focus();
        });
      });
    }
    function choose(k) {
      var r = ROWS[row];
      if (k === r.ok) {
        row++; ctx.sfx('correct'); render();
        if (row === ROWS.length) { ctx.note('כל חמש השורות נומקו: כל טענה קיבלה נימוק אחד מתאים.', 'good'); ctx.burst(14); ctx.solved(); }
        else ctx.note('נכון. עוברים לטענה ' + m(ROWS[row].claim) + '.', 'good');
        var nb = box.querySelector('[data-k]'); if (nb) nb.focus();
      } else { ctx.sfx('error'); ctx.note(r.o[k][1]); }
    }
    ctx.register('tableBank', box);
    ctx.note('נתון: ' + m('AB = AC') + ' ו־D אמצע BC. להוכיח: ' + m('ΔABD ≅ ΔACD') + '. בחרו נימוק לכל טענה לפי הסדר.');
    render();
  }

  /* סצנה 3: מוצאים את הצעד הפגום */
  var PROOFS = [
    { given: 'AB = AC', goal: '∠B = ∠C', bad: 1, lines: [
      ['AB = AC, נתון', 'צעד תקין: זה הנתון.'],
      ['∠B = ∠C, כי זוויות הבסיס שוות', 'זה מעגלי: המסקנה משמשת נימוק לעצמה, ועוד לא הוכח דבר.'],
      ['BD = DC, D אמצע BC, נתון', 'צעד תקין לפי הנתון.']] },
    { given: 'BD = DC', goal: 'AD ⟂ BC', bad: 2, lines: [
      ['BD = DC, נתון', 'צעד תקין: זה הנתון.'],
      ['AD = AD, צלע משותפת', 'צעד תקין: אותו קטע בשני המשולשים.'],
      ['AD ⟂ BC, כי זה נראה ישר בשרטוט', 'נראה בשרטוט אינו נימוק. השרטוט אינו בקנה מידה, ואנכיות צריכה הוכחה.']] },
    { given: '∠1 + ∠2 = 180°', goal: '∠2 = 70°', bad: 2, lines: [
      ['∠1 + ∠2 = 180°, זוויות צמודות על ישר', 'צעד תקין: סכום זוויות צמודות הוא 180°.'],
      ['∠1 = 110°, נתון', 'צעד תקין: זה נתון.'],
      ['∠2 = 110°, כי זוויות קודקודיות', 'זוויות צמודות אינן קודקודיות. צמודות סכומן 180°, ולכן ∠2 = 70°.']] }
  ];

  function flawScene(ctx) {
    ctx.draw('<polygon points="60,150 200,30 340,150" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + svgText(201, 118, 'לא לפי קנה מידה', 15, MAIN));
    var p = 0, box = ctx.extra('');
    box.hidden = false;
    function render() {
      if (p >= PROOFS.length) { box.innerHTML = '<b>שלושת הצעדים הפגומים נמצאו.</b>'; return; }
      var pr = PROOFS[p];
      var h = '<div style="margin-bottom:6px"><b>הוכחה ' + (p + 1) + ' מתוך 3.</b> נתון ' + bdi(pr.given) + ', להוכיח ' + bdi(pr.goal) + '.</div>'
        + '<div role="group" aria-label="שורות ההוכחה" style="display:grid;gap:6px">';
      pr.lines.forEach(function (l, k) { h += '<button type="button" data-l="' + k + '" style="' + BTN + 'text-align:start">' + (k + 1) + '. ' + bdi(l[0]) + '</button>'; });
      box.innerHTML = h + '</div>';
      var bs = [].slice.call(box.querySelectorAll('[data-l]'));
      bs.forEach(function (bt, k) {
        bt.addEventListener('click', function () { pick(k); });
        bt.addEventListener('keydown', function (e) {
          var d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
          if (!d) return;
          e.preventDefault(); bs[(k + d + bs.length) % bs.length].focus();
        });
      });
    }
    function pick(k) {
      var pr = PROOFS[p];
      if (k === pr.bad) {
        ctx.sfx('correct'); ctx.note('נכון. ' + pr.lines[k][1], 'good'); p++; render();
        if (p === PROOFS.length) { ctx.burst(14); ctx.solved(); }
        else { var nb = box.querySelector('[data-l]'); if (nb) nb.focus(); }
      } else { ctx.sfx('error'); ctx.note(pr.lines[k][1] + ' חפשו את השורה שאינה מנומקת כראוי.'); }
    }
    ctx.register('flawBox', box);
    ctx.note('בכל הוכחה שורה אחת אינה תקינה. בחרו אותה בלחיצה, או עם Tab, חיצים ו־Enter.');
    render();
  }

  var steps = [
    {
      mode: 'intro', tA: 'בונים הוכחה', sub: 'הוכחה היא סיפור קצר: כל משפט בו מסביר למה הוא נכון.',
      tip: 'שלום, אני אליהו. בהוכחה לכל טענה יש נימוק: נתון, הגדרה או משפט. נבנה אחת יחד.',
      emoji: '📐', eq: m('2 · ∠ABD = 180°'),
      note: 'שתי עמודות: טענה ונימוק. שלוש תוויות: נתון, מסקנת ביניים, להוכיח. דוגמה: ' + m('∠ABD') + ' ו־' + m('∠DBC') + ' צמודות על ישר ' + m('ABC') + ', ו־' + m('∠ABD = ∠DBC') + ' (נתון). סכומן ' + m('180°') + ', ולכן ' + m('∠ABD = 90°') + '. בכל סצנה אפשר לפעול בגרירה, בכפתורי המסך או במקלדת.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'נתון או מסקנה', sub: 'מיינו ארבעה כרטיסים: נתון, נימוק או להוכיח. גררו כרטיס, או השתמשו בכפתורי הקופסאות, או במקלדת: Tab לכרטיס, חיצים לבחירת קופסה ו־Enter להנחה.',
      tip: 'מה שנאמר בשאלה הוא נתון. מה שנכון תמיד הוא נימוק. מה שעוד לא ידוע הוא להוכיח.',
      cue: 'מיינו את כל ארבעת הכרטיסים', cueDone: 'כל הכרטיסים במקום. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש ABC שבו AB שווה ל־AC, והנקודה D אמצע BC עם הקטע AD',
      nudge: { target: 'sortBox', text: 'לחצו על כפתור הקופסה שמתחת לכל כרטיס, או גררו את הכרטיס.' }, setup: sortScene
    },
    {
      mode: 'quiz', tA: 'מה גודל הזווית?', sub: m('ABC') + ' ישר, ' + m('∠ABD = ∠DBC') + ' (נתון). מה גודל ' + m('∠ABD') + '?',
      tip: 'זוויות צמודות על ישר מסתכמות ב־' + m('180°') + '. הנתון אומר ששתיהן שוות.', btn: 'המשך ←',
      win: 'נכון. ' + m('180° ÷ 2 = 90°') + '.', wrongSay: 'הנתון הוא מספר ולא מראה. סכום שתי הזוויות הצמודות הוא 180°.',
      opts: [
        { t: m('90°'), c: true, f: m('180° ÷ 2 = 90°') + '. שתי הזוויות שוות וסכומן ' + m('180°') + '.' },
        { t: m('180°'), f: 'זה סכום שתי הזוויות ולא כל אחת מהן. צריך לחלק בשתיים.' },
        { t: m('45°'), f: 'חילקת בשתיים פעמיים. 180° ÷ 2 כבר נותן את הזווית.' },
        { t: m('60°'), f: 'זה ניחוש לפי השרטוט. נתון אינו מראה אלא מספר, והחישוב הוא 180° ÷ 2.' }
      ],
      hints: ['זוויות צמודות על ישר מסתכמות ב־' + m('180°') + '.', 'שתי הזוויות שוות, לכן ' + m('2 · ∠ABD = 180°') + '.', m('180° ÷ 2 = 90°')]
    },
    {
      mode: 'scene', tA: 'טבלת טענה ונימוק', sub: 'לכל טענה בחרו נימוק, בלחיצה על כפתורי המסך או במקלדת: Tab, חיצים ו־Enter.',
      tip: 'נתון ' + m('AB = AC') + ' ו־D אמצע BC. כל טענה חייבת נימוק אחד מתאים.',
      cue: 'נמקו את חמש השורות', cueDone: 'כל השורות מנומקות. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש ABC עם AB שווה ל־AC, האמצע D של BC והקטע AD, וטבלת טענה ונימוק',
      nudge: { target: 'tableBank', text: 'בחרו נימוק לטענה המסומנת. נראה בשרטוט אינו נימוק.' }, setup: tableScene
    },
    {
      mode: 'quiz', tA: 'נימוק לצלע משותפת', sub: 'מה הנימוק לטענה ' + m('AD = AD') + '?',
      tip: 'חשבו על קטע אחד ששייך לשני המשולשים.', btn: 'המשך ←',
      win: 'נכון. אותו קטע שייך לשני המשולשים.', wrongSay: 'שאלו: מי נתן לנו את הטענה, השאלה או השרטוט?',
      opts: [
        { t: 'צלע משותפת', c: true, f: 'אותו קטע שייך לשני המשולשים, ולכן הוא שווה לעצמו.' },
        { t: 'נתון', f: 'לא נתון, ואין לו מקור בשאלה.' },
        { t: 'נראה שווה בשרטוט', f: 'מראה אינו נימוק.' },
        { t: m('D') + ' אמצע ' + m('AD'), f: m('D') + ' אמצע ' + m('BC') + ' ולא אמצע ' + m('AD') + '.' }
      ],
      hints: ['AD היא צלע של ' + m('ΔABD') + ' וגם של ' + m('ΔACD') + '.', 'אם קטע שייך לשניהם, הוא נקרא צלע משותפת.', 'הנימוק הוא צלע משותפת.']
    },
    {
      mode: 'quiz', tA: 'נימוק לזוויות', sub: 'מה הנימוק לטענה ' + m('∠B = ∠C') + ' אחרי ' + m('ΔABD ≅ ΔACD') + '?',
      tip: 'חפיפה אומרת שכל הצלעות והזוויות המתאימות שוות.', btn: 'המשך ←',
      win: 'נכון. במשולשים חופפים זוויות מתאימות שוות.', wrongSay: 'שאלו אילו משולשים כבר הוכחנו חופפים.',
      opts: [
        { t: 'זוויות מתאימות במשולשים חופפים שוות', c: true, f: 'ΔABD ≅ ΔACD, ולכן זוויות מתאימות שוות.' },
        { t: 'זוויות קודקודיות שוות', f: 'אין כאן שני ישרים נחתכים.' },
        { t: 'סכום זוויות במשולש 180°', f: 'הסכום מסכם קשר, ואינו מראה ששתי זוויות שוות.' },
        { t: m('AB = AC') + ', נתון', f: 'זה נתון על צלעות ולא נימוק לזוויות. השימוש בו כך דורש עוד משפט.' }
      ],
      hints: ['הוכחנו ש־' + m('ΔABD ≅ ΔACD') + '.', 'ב' + 'משולשים חופפים כל זוג זוויות מתאימות שווה.', m('∠B') + ' ו־' + m('∠C') + ' מתאימות.']
    },
    {
      mode: 'scene', tA: 'מוצאים צעד פגום', sub: 'בשלוש הוכחות קצרות מצאו את השורה הפגומה. בחרו בכפתורי המסך או במקלדת: Tab, חיצים ו־Enter.',
      tip: 'חפשו שורה מעגלית, שורה שנראית בשרטוט בלבד, או נימוק שאינו מתאים.',
      cue: 'מצאו את שלושת הצעדים הפגומים', cueDone: 'מצאתם את שלושתם. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 170], alt: 'משולש שאינו מצוייר לפי קנה מידה, עם הכיתוב לא לפי קנה מידה',
      nudge: { target: 'flawBox', text: 'בדקו בכל שורה: האם יש נימוק תקף, או שהיא מניחה את המסקנה?' }, setup: flawScene
    },
    {
      mode: 'quiz', tA: 'איזה צעד פוסל?', sub: 'בהוכחה ש־' + m('∠B = ∠C') + ' איזה צעד פוסל אותה?',
      tip: 'חפשו צעד שמשתמש במה שצריך להוכיח.', btn: 'המשך ←',
      win: 'נכון. המסקנה שימשה כנתון, וזו מעגליות.', wrongSay: 'שלושת הצעדים האחרים נשענים על נתון או על צלע משותפת.',
      opts: [
        { t: m('∠B = ∠C') + ' לכן ' + m('ΔABD ≅ ΔACD'), c: true, f: 'זו המסקנה ששימשה כנתון. עדיין לא הוכח ש־' + m('∠B = ∠C') + '.' },
        { t: m('AB = AC') + ', נתון', f: 'צעד תקין: זה נתון.' },
        { t: m('AD = AD') + ', צלע משותפת', f: 'צעד תקין: אותו קטע בשני המשולשים.' },
        { t: m('BD = DC') + ', ' + m('D') + ' אמצע ' + m('BC'), f: 'צעד תקין לפי הנתון.' }
      ],
      hints: ['הטענה להוכיח היא ' + m('∠B = ∠C') + '.', 'האם אחד הצעדים כבר מניח אותה?', 'צעד שמשתמש בטענה להוכחה כנתון הוא מעגלי.']
    },
    {
      mode: 'quiz', tA: 'זוויות קודקודיות', sub: 'זוויות קודקודיות: ' + m('∠1 = 3x + 10') + ' ו־' + m('∠2 = 5x − 20') + '. מה גודל הזווית הצמודה ל־' + m('∠1') + '?',
      tip: 'קודקודיות שוות: ' + m('3x + 10 = 5x − 20') + '. אחר כך הזווית הצמודה היא ' + m('180°') + ' פחות ' + m('∠1') + '.', btn: 'לסיכום ←',
      win: 'נכון. ' + m('x = 15') + ', ' + m('∠1 = 55°') + ', והצמודה ' + m('180° − 55° = 125°') + '.', wrongSay: 'קודם פתרו את x, אחר כך חשבו ∠1, ורק בסוף את הצמודה.',
      opts: [
        { t: m('125°'), c: true, f: m('2x = 30') + ', ' + m('x = 15') + ', ' + m('∠1 = 55°') + ', והצמודה ' + m('180° − 55° = 125°') + '.' },
        { t: m('55°'), f: 'זו ∠1 עצמה, שקודקודית ל־∠2. הצמודה מסתכמת איתה ל־' + m('180°') + '.' },
        { t: m('35°'), f: 'חיסרת מ־90° במקום מ־' + m('180°') + '. זוויות צמודות על ישר מסתכמות ב־180°.' },
        { t: m('15°'), f: 'זה ערך x ולא גודל זווית. צריך להציב ' + m('x = 15') + ' ב־' + m('3x + 10') + '.' }
      ],
      hints: ['זוויות קודקודיות שוות: ' + m('3x + 10 = 5x − 20') + '.', m('2x = 30') + ', לכן ' + m('x = 15') + ' ו־' + m('∠1 = 55°') + '.', m('180° − 55° = 125°')]
    },
    {
      mode: 'finish', tA: 'בנית הוכחה', sub: 'בדקת: נתון, נימוק, מסקנה.',
      tip: 'כל הכבוד. כל טענה קיבלה נימוק, ולא הסתמכת על מראה או על המסקנה.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'מה שלמדת:',
      formula: 'טענה + נימוק = צעד'
    }
  ];

  window.NoamGame.boot({
    slug: 'geometric-proof-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זוויות צמודות על ישר', math: '180° ÷ 2 = 90°' },
      { step: 4, name: 'נימוק לצלע משותפת', math: 'AD = AD' },
      { step: 5, name: 'נימוק לזוויות מתאימות', math: '\u0394ABD \u2245 \u0394ACD \u21D2 \u2220B = \u2220C' },
      { step: 7, name: 'זיהוי מעגליות', math: '\u2220B = \u2220C' },
      { step: 8, name: 'זוויות קודקודיות וצמודות', math: '180° \u2212 55° = 125°' }
    ],
    bonus: {
      label: 'מכונת הוכחה', closeLabel: 'סגור את המכונה',
      hint: 'קבל נתונים וחשב זוויות בסיס עם נימוק.',
      setup: function (box, ctx) {
        var apex = 40, guess = 0;
        box.innerHTML = '<div class="bTitle">מכונת הוכחה</div>'
          + '<div class="bSub">נתון ' + bdi('AB = AC') + ' וזווית ראש. חשב זווית בסיס אחת. מותר ללחוץ על הכפתורים או להשתמש בחיצי המקלדת.</div>'
          + '<div class="bChip" data-apex dir="ltr"></div>'
          + '<div dir="ltr" style="display:flex;gap:8px;align-items:center;justify-content:center;margin:8px 0">'
          + '<button type="button" data-delta="-1" aria-label="הקטן את הניחוש במעלה אחת" style="' + BTN + '">\u2212</button>'
          + '<span class="math" data-guess role="status" tabindex="0" aria-label="הניחוש" style="min-width:56px;min-height:44px;display:inline-flex;align-items:center;justify-content:center">0°</span>'
          + '<button type="button" data-delta="1" aria-label="הגדל את הניחוש במעלה אחת" style="' + BTN + '">+</button></div>'
          + '<div class="bOk" data-ok role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-check style="' + BTN + '">בדוק</button> '
          + '<button type="button" class="bDice" data-roll style="' + BTN + '">🎲 נתונים חדשים</button>';
        var ok = box.querySelector('[data-ok]'), gv = box.querySelector('[data-guess]');
        function draw() {
          box.querySelector('[data-apex]').textContent = '\u2220A = ' + apex + '°, AB = AC';
          gv.textContent = guess + '°'; ok.hidden = true;
        }
        function bump(d) { guess = clamp(guess + d, 0, 90); ctx.sfx('click'); gv.textContent = guess + '°'; ok.hidden = true; }
        box.querySelectorAll('[data-delta]').forEach(function (b) {
          b.addEventListener('click', function () { bump(Number(b.getAttribute('data-delta'))); });
        });
        gv.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); bump(1); }
          else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); bump(-1); }
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var answer = (180 - apex) / 2;
          ok.hidden = false;
          var steps2 = 'נימוק: ' + 'AB = AC' + ' ולכן זוויות הבסיס שוות. החישוב: (180° \u2212 ' + apex + '°) \u00F7 2 = ' + answer + '°.';
          if (guess === answer) { ok.textContent = 'נכון! ' + steps2; ok.style.color = GOOD; ctx.sfx('correct'); }
          else { ok.textContent = 'עוד לא. ' + steps2; ok.style.color = BAD; ctx.sfx('error'); }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          apex = 20 + 2 * Math.floor(Math.random() * 41); guess = 0; ctx.sfx('click'); draw();
        });
        draw();
      }
    }
  });
}());
