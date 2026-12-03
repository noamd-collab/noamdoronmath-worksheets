/**
 * הוכחה בשלבים במשולש שווה־שוקיים — סדר הטענות, נימוק לכל שלב ובדיקת הנתון.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 300;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = '#f59e0b', WARMSOFT = '#fdf0d8', GOOD = '#1d7a46', MUTED = '#475569', BAD = '#b91c1c';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function mathT(x, y, text, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif"'
      + ' font-size="' + (size || 16) + '" font-weight="700" fill="' + (colour || INK) + '">' + text + '</text>';
  }
  function hebT(x, y, text, size, colour) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" text-anchor="middle" font-family="Heebo, sans-serif"'
      + ' font-size="' + (size || 14) + '" font-weight="700" fill="' + (colour || INK) + '">' + text + '</text>';
  }
  var FOCUS_CSS = '<style>#rowsG:focus-visible,#reasonsG:focus-visible{outline:4px solid ' + WARM + ';outline-offset:2px}</style>';

  /* ---------- סצנה 1: מסדרים את שורות ההוכחה ---------- */
  var CARDS = [
    { m: 'AB = AC', c: 'השוקיים שוות', r: 'נימוק: נתון' },
    { m: '△ABC', c: 'המשולש שווה־שוקיים', r: 'נימוק: שתי שוקיים שוות' },
    { m: '∠B = ∠C', c: 'זוויות הבסיס שוות', r: 'נימוק: משפט זוויות הבסיס' },
    { m: '∠B + ∠C = 136°', c: 'סכום זוויות הבסיס', r: 'נימוק: סכום זוויות במשולש' },
    { m: '∠B = ∠C = 68°', c: 'כל זווית בסיס', r: 'נימוק: שוות, לכן חצי מהסכום' }
  ];

  function orderScene(ctx) {
    var order = [2, 4, 0, 3, 1], sel = 0, done = false;
    var PITCH = 57;
    ctx.draw(FOCUS_CSS + '<g id="rowsG" tabindex="0" role="group" aria-label="" style="cursor:grab;touch-action:none"></g>');
    var g = ctx.el('rowsG');
    function say(text, tone) { ctx.note(text, tone); }
    function render() {
      var html = '';
      order.forEach(function (id, pos) {
        var c = CARDS[id], y = 8 + pos * PITCH, on = pos === sel;
        html += '<g><rect x="6" y="' + y + '" width="390" height="52" rx="10" fill="' + (on ? WARMSOFT : '#fff')
          + '" stroke="' + (on ? WARM : LINE) + '" stroke-width="' + (on ? 4 : 2) + '"/>'
          + mathT(99, y + 32, c.m, 17) + hebT(290, y + 23, c.c, 15, INK) + hebT(290, y + 42, c.r, 12.5, MUTED)
          + mathT(382, y + 31, String(pos + 1), 15, MAIN) + '</g>';
      });
      g.innerHTML = html;
      g.setAttribute('aria-label', 'חמש שורות הוכחה. נבחרה שורה ' + (sel + 1) + ': ' + CARDS[order[sel]].c
        + '. חץ למעלה או למטה מזיז, אנטר או רווח עוברים לשורה הבאה.');
      ctx.caption(m('AB = AC') + ' ⇒ ' + m('∠B = ∠C = 68°'));
    }
    function moveSel(to) {
      to = clamp(to, 0, 4);
      if (to === sel) return;
      var c = order.splice(sel, 1)[0];
      order.splice(to, 0, c);
      sel = to; ctx.sfx('tick'); render();
      say('הכרטיס "' + CARDS[order[sel]].c + '" נמצא עכשיו בשורה ' + (sel + 1) + '.');
    }
    function pick(pos) { sel = clamp(pos, 0, 4); ctx.sfx('click'); render(); }
    function check() {
      var i = 0;
      while (i < 5 && order[i] === i) i++;
      if (i === 5) {
        say('נכון! נתון, שווה־שוקיים, שוויון זוויות, סכום ואז חילוק. כל שורה נשענת על הקודמות: ' + m('180° − 44° = 136°') + ' ו־' + m('136° ÷ 2 = 68°') + '.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
        return;
      }
      ctx.sfx('error');
      var got = order[i];
      if (i === 0) say('הוכחה פותחת בנתון. בשורה הראשונה צריך את מה שנתון בשאלה, לא מסקנה.');
      else if (got >= 3 && i <= 2) say('קפצת למסקנה: חישוב ' + m('68°') + ' או סכום לפני שהצדקת ' + m('∠B = ∠C') + '. קודם שוויון, ואחר כך מחשבים.');
      else if (got === 2 && i === 1) say('משפט זוויות הבסיס חל רק על משולש שווה־שוקיים. קודם קובעים שהמשולש שווה־שוקיים, ורק אחר כך מנמקים זוויות.');
      else if (got === 4 && i === 3) say('לא מחלקים בשתיים לפני שמחשבים את הסכום ' + m('∠B + ∠C') + '.');
      else if (got === 0) say('הנתון ' + m('AB = AC') + ' חייב לבוא לפני כל טענה שנשענת עליו.');
      else say('בשורה ' + (i + 1) + ' הכרטיס עוד לא מתאים: כל שורה צריכה להיסמך על השורות שלפניה.');
    }
    ctx.button('הקדם כרטיס ↑', function () { moveSel(sel - 1); }, { id: 'ordUp', target: 'ordCtl' });
    ctx.button('אחר כרטיס ↓', function () { moveSel(sel + 1); }, { id: 'ordDown' });
    ctx.button('כרטיס הבא', function () { pick((sel + 1) % 5); }, { ghost: true, id: 'ordNext' });
    ctx.button('בדוק סדר', check, { id: 'ordCheck', target: 'ordCheck' });
    g.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(sel - 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(sel + 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick((sel + 1) % 5); }
    });
    ctx.drag(g, {
      start: function (x, y) { pick(Math.floor((y - 8) / PITCH)); g.focus(); },
      move: function (x, y) { moveSel(Math.floor((y - 8) / PITCH)); }
    });
    ctx.register('ordCtl', ctx.el('ordUp'));
    render();
    say('נתון ' + m('AB = AC') + ' ו־' + m('∠A = 44°') + '. סדר את חמש השורות מהנתון ועד המסקנה.');
  }

  /* ---------- סצנה 2: נימוק לכל שורה ---------- */
  var REASONS = [
    'זוויות בסיס שוות במשולש שווה־שוקיים',
    'סכום זוויות במשולש הוא 180°',
    'חצי מהסכום, כי הזוויות שוות',
    'חוצה זווית הראש',
    'נראה סימטרי בציור'
  ];
  var R_MSG = [
    'משפט זוויות הבסיס מוכיח שוויון זוויות, אבל זו לא הסיבה לטענה הזאת.',
    'סכום 180° מחשב סכום; הוא לא מראה ששתי זוויות שוות.',
    'חילוק בשתיים מותר רק אחרי שכבר הוכח ששתי הזוויות שוות.',
    'חוצה זווית לא נתון באף שורה של ההוכחה הזאת.',
    '"נראה סימטרי" אינו נימוק. צריך נתון או משפט.'
  ];
  var CLAIMS = [
    { m: '∠B = ∠C', ans: 0 },
    { m: '∠B + ∠C = 136°', ans: 1 },
    { m: '∠B = 68°', ans: 2 }
  ];

  function reasonScene(ctx) {
    var chosen = [4, 0, 3], sel = 0, done = false, PITCH = 90;
    ctx.draw(FOCUS_CSS + '<g id="reasonsG" tabindex="0" role="group" aria-label="" style="cursor:ns-resize;touch-action:none"></g>');
    var g = ctx.el('reasonsG');
    function render() {
      var html = '';
      CLAIMS.forEach(function (c, i) {
        var y = 10 + i * PITCH, on = i === sel;
        html += '<g><rect x="6" y="' + y + '" width="390" height="82" rx="10" fill="' + (on ? WARMSOFT : '#fff')
          + '" stroke="' + (on ? WARM : LINE) + '" stroke-width="' + (on ? 4 : 2) + '"/>'
          + mathT(110, y + 31, c.m, 18) + hebT(320, y + 29, 'שורה ' + (i + 1) + ' — מה הנימוק?', 13, MUTED)
          + '<rect x="16" y="' + (y + 42) + '" width="370" height="32" rx="8" fill="' + SOFT + '" stroke="' + LINE + '" stroke-width="1.5"/>'
          + mathT(30, y + 64, '‹', 20, MAIN) + mathT(372, y + 64, '›', 20, MAIN)
          + hebT(201, y + 63, REASONS[chosen[i]].replace('180°', '180'), 14, INK) + '</g>';
      });
      g.innerHTML = html;
      g.setAttribute('aria-label', 'שלוש שורות הוכחה. נבחרה שורה ' + (sel + 1) + ', הנימוק שלה: ' + REASONS[chosen[sel]]
        + '. חיצים ימין ושמאל מחליפים נימוק, חיצים למעלה ולמטה עוברים שורה.');
      ctx.caption(m('180° − 44° = 136°') + ' · ' + m('136° ÷ 2 = 68°'));
    }
    function setReason(i, v) {
      v = clamp(v, 0, 4);
      if (v === chosen[i]) return;
      chosen[i] = v; ctx.sfx('tick'); render();
      ctx.note('בשורה ' + (i + 1) + ' נבחר הנימוק: ' + REASONS[v]);
    }
    function selRow(i) { sel = clamp(i, 0, 2); ctx.sfx('click'); render(); }
    function check() {
      var bad = -1, i;
      for (i = 0; i < 3; i++) if (chosen[i] !== CLAIMS[i].ans) { bad = i; break; }
      if (bad < 0) {
        ctx.note('נכון! ' + m('∠B = ∠C') + ' מזוויות הבסיס, הסכום מ־' + m('180°') + ' פחות זווית הראש, והחילוק בשתיים רק אחרי ששתי הזוויות שוות.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
        return;
      }
      ctx.sfx('error');
      ctx.note('שורה ' + (bad + 1) + ': ' + R_MSG[chosen[bad]]);
    }
    function step(d) { setReason(sel, chosen[sel] + d); }
    ctx.button('נימוק קודם', function () { step(-1); }, { id: 'rsPrev', target: 'rsCtl' });
    ctx.button('נימוק הבא', function () { step(1); }, { id: 'rsNext' });
    ctx.button('שורה הבאה', function () { selRow((sel + 1) % 3); }, { ghost: true, id: 'rsRow' });
    ctx.button('בדוק נימוקים', check, { id: 'rsCheck', target: 'rsCheck' });
    g.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); selRow(sel - 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); selRow(sel + 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); }
    });
    var y0 = 0, i0 = 0;
    ctx.drag(g, {
      start: function (x, y) { sel = clamp(Math.floor((y - 10) / PITCH), 0, 2); y0 = y; i0 = chosen[sel]; render(); g.focus(); },
      move: function (x, y) { setReason(sel, i0 + Math.round((y - y0) / 24)); }
    });
    ctx.register('rsCtl', ctx.el('rsPrev'));
    render();
    ctx.note('נתון ' + m('AB = AC') + ' ו־' + m('∠A = 44°') + '. בחר נימוק לכל אחת משלוש השורות.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'הוכחה בשלבים', sub: 'כל שורה בהוכחה צריכה נימוק, ולכל נימוק יש מקום משלו בסדר.',
      tip: 'שלום, אני אליהו. נבנה הוכחה במשולש שווה־שוקיים: קודם הנתון, אחר כך נימוק, ורק בסוף חישוב.',
      emoji: '🪜', eq: m('AB = AC'),
      note: 'בהוכחה לא כותבים משהו כי הוא נראה נכון בציור. בכל סצנה אפשר לסדר בגרירה, בכפתורי המסך או במקלדת: חצים, אנטר ורווח.',
      cue: 'לחץ כדי להתחיל', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מסדרים את ההוכחה',
      sub: 'סדר חמש שורות בגרירה, בכפתורי "הקדם" ו"אחר", או במקלדת: חץ למעלה ולמטה מזיז, אנטר או רווח עוברים לכרטיס הבא. אחר כך לחץ "בדוק סדר".',
      tip: 'התחל בנתון. כל שורה נשענת על השורות שלפניה, וחישוב בא רק אחרי שהצדקת שוויון.',
      cue: 'סדר את השורות ובדוק', cueDone: 'הסדר נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'חמש שורות הוכחה על משולש שווה־שוקיים, כל אחת עם טענה ונימוק, שמסדרים מלמעלה למטה',
      nudge: { target: 'ordCtl', text: 'אפשר להזיז כרטיס בכפתורי הקדם ואחר, בחיצי המקלדת או בגרירה, ואז לבדוק.' }, setup: orderScene
    },
    {
      mode: 'quiz', tA: 'מחשבים זווית ראש', sub: 'במשולש ' + m('ABC') + ' נתון ' + m('∠B = ∠C = 50°') + '. מה גודל ' + m('∠A') + '?',
      tip: 'שתי זוויות הבסיס יחד הן ' + m('100°') + '. החסר אותן מ־' + m('180°') + '.', btn: 'המשך ←',
      win: 'נכון. ' + m('180° − 50° − 50° = 80°') + '.', wrongSay: 'חבר את שתי הזוויות הנתונות ואז החסר מ־180°.',
      opts: [
        { t: m('100°'), f: 'זה סכום זוויות הבסיס בלבד. עוד צריך להחסיר אותו מ־' + m('180°') + '.' },
        { t: m('50°'), f: 'העתקת זווית בסיס. זווית הראש היא מה שנשאר אחרי שתי זוויות הבסיס.' },
        { t: m('80°'), c: true, f: m('50° + 50° = 100°') + ', ולכן ' + m('180° − 100° = 80°') + '.' },
        { t: m('130°'), f: 'חיסרת רק זווית בסיס אחת מ־' + m('180°') + '. יש שתי זוויות בסיס.' }
      ],
      hints: ['סכום שלוש הזוויות במשולש הוא ' + m('180°') + '.', 'שתי זוויות הבסיס: ' + m('50° + 50° = 100°') + '.', m('180° − 100° = 80°')]
    },
    {
      mode: 'scene', tA: 'נימוק לכל שורה',
      sub: 'בחר נימוק לכל שורה בגרירה למעלה ולמטה, בכפתורי "נימוק קודם" ו"נימוק הבא", או במקלדת: חצים ימין ושמאל מחליפים נימוק, חצים למעלה ולמטה עוברים שורה, אנטר בודק.',
      tip: 'בכל שורה שאל: מה הסיבה לכך שהטענה נכונה? סכום מחשבים, שוויון מוכיחים.',
      cue: 'התאם נימוק לכל שורה ובדוק', cueDone: 'כל הנימוקים נכונים. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'שלוש טענות בהוכחה, ולכל אחת נימוק שאפשר להחליף מתוך חמש אפשרויות',
      nudge: { target: 'rsCtl', text: 'החלף נימוק בכפתורים, בחיצי המקלדת או בגרירה, ואז בדוק.' }, setup: reasonScene
    },
    {
      mode: 'quiz', tA: 'הנימוק לשוויון הזוויות', sub: 'בהוכחה נכתב ' + m('∠B = ∠C') + '. נתון ' + m('AB = AC') + '. מה הנימוק?',
      tip: 'חפש משפט שמוביל משוויון שוקיים לשוויון זוויות, לא חישוב.', btn: 'המשך ←',
      win: 'נכון. שוקיים שוות גוררות זוויות בסיס שוות.', wrongSay: 'הנימוק צריך להסביר למה הזוויות שוות, לא רק לחשב.',
      opts: [
        { t: 'סכום זוויות המשולש הוא 180°', f: 'הסכום לא מראה שוויון. הוא נותן קשר בין שלוש הזוויות, לא בין שתיים מהן.' },
        { t: 'חוצה זווית הראש', f: 'חוצה זווית לא נתון כאן. אי אפשר לנמק במשהו שלא נתון.' },
        { t: 'זוויות הבסיס במשולש שווה־שוקיים שוות', c: true, f: 'נתון ' + m('AB = AC') + ', ולכן המשולש שווה־שוקיים וזוויות הבסיס שוות.' },
        { t: 'כי נראה סימטרי בציור', f: 'מראה הציור אינו נימוק. מה שמצדיק הוא הנתון והמשפט.' }
      ],
      hints: ['איזו עובדה נתונה בשאלה?', 'שוקיים שוות הן ההגדרה של משולש שווה־שוקיים.', 'במשולש כזה זוויות הבסיס שוות.']
    },
    {
      mode: 'quiz', tA: 'מחפשים את x', sub: 'נתון ' + m('AB = AC') + ', ' + m('∠B = (2x + 10)°') + ' ו־' + m('∠C = 70°') + '. מה ערכו של ' + m('x') + '?',
      tip: 'שוקיים שוות, לכן זוויות הבסיס שוות. השווה ' + m('2x + 10') + ' ל־' + m('70') + '.', btn: 'המשך ←',
      win: 'נכון. ' + m('2x + 10 = 70') + ', ' + m('2x = 60') + ', ' + m('x = 30') + '.', wrongSay: 'השווה את שתי זוויות הבסיס ואז פתור משוואה.',
      opts: [
        { t: m('35'), f: 'חילקת ' + m('70') + ' בשתיים בלי להחסיר את ' + m('10') + '. קודם ' + m('2x = 70 − 10') + '.' },
        { t: m('60'), f: 'הגעת ל־' + m('2x = 60') + ' אבל שכחת לחלק בשתיים.' },
        { t: m('30'), c: true, f: m('2x + 10 = 70') + ' ⇒ ' + m('2x = 60') + ' ⇒ ' + m('x = 30') + '.' },
        { t: m('70'), f: 'העתקת את גודל הזווית. ' + m('70°') + ' הוא ערך הזווית, לא ערך ' + m('x') + '.' }
      ],
      hints: ['זוויות הבסיס שוות: ' + m('2x + 10 = 70') + '.', 'החסר ' + m('10') + ' משני האגפים.', m('2x = 60') + '. עכשיו חלק בשתיים.']
    },
    {
      mode: 'quiz', tA: 'נראה סימטרי', sub: 'משולש ' + m('ABC') + ' מצויר כמעט סימטרי, בלי סימוני שוויון ובלי נתון. מה מותר לכתוב בהוכחה?',
      tip: 'בהוכחה כותבים רק מה שנתון או מה שנובע מנתון בעזרת משפט.', btn: 'לסיכום ←',
      win: 'בדיוק. בלי נתון על השוקיים אי אפשר להסיק שוויון, ולכן אין משפט זוויות בסיס.',
      wrongSay: 'שאל את עצמך: איפה כתוב בנתונים שהצלעות שוות?',
      opts: [
        { t: m('AB = AC') + ' כי הציור נראה סימטרי', f: 'ציור אינו נתון. ייתכן שהצלעות לא שוות בכלל.' },
        { t: 'אי אפשר להסיק ' + m('AB = AC') + ' בלי נתון', c: true, f: 'נכון. צריך נתון או משפט שמצדיק שוויון שוקיים לפני שמשתמשים במשפט הבסיס.' },
        { t: m('∠B = ∠C') + ' כי הן נראות שוות', f: 'גם זוויות שנראות שוות אינן הוכחה. בלי שוקיים שוות אין משפט זוויות בסיס.' },
        { t: m('∠A = 60°') + ' כי המשולש נראה שווה־צלעות', f: 'אין נתון שהמשולש שווה־צלעות. הגודל ' + m('60°') + ' הוא ניחוש מהציור.' }
      ],
      hints: ['איזה נתון כתוב בשאלה על הצלעות?', 'בלי נתון, המראה בציור הוא רק ניחוש.', 'הוכחה מתחילה בנתון, לא בציור.']
    },
    {
      mode: 'finish', tA: 'סיימת את ההוכחה בשלבים',
      sub: 'נתון, נימוק, חישוב — בסדר הזה, ובלי להסתמך על מראה הציור.',
      tip: 'כל הכבוד. סידרת הוכחה, נימקת כל שורה ובדקת מתי אין נתון.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻', finalLead: 'הקשר שלמדת:',
      formula: m('AB = AC ⇒ ∠B = ∠C')
    }
  ];

  window.NoamGame.boot({
    slug: 'isosceles-triangle-proof-steps-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חישוב זווית הראש', math: '180° − 50° − 50° = 80°' },
      { step: 4, name: 'נימוק לשוויון זוויות', math: 'AB = AC ⇒ ∠B = ∠C' },
      { step: 5, name: 'משוואה מזוויות בסיס', math: '2x + 10 = 70' },
      { step: 6, name: 'לא מסיקים מהציור', math: 'AB = AC' }
    ],
    bonus: {
      label: 'מכונת זוויות הבסיס', closeLabel: 'סגור את המכונה',
      hint: 'קבל זווית ראש זוגית וחשב כל זווית בסיס.',
      setup: function (box, ctx) {
        var apex = 44, guess = 0;
        box.innerHTML = '<div class="bTitle">מכונת זוויות הבסיס</div>'
          + '<div class="bSub">זווית הראש זוגית. חשב זווית בסיס אחת בכפתורים, ובדוק.</div>'
          + '<div class="bChip" data-apex dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit"><b>β</b>'
          + '<button type="button" data-delta="-1" aria-label="הקטן את הניחוש במעלה אחת" style="min-width:44px;min-height:44px">−</button>'
          + '<span class="var math" data-guess aria-live="polite">0°</span>'
          + '<button type="button" data-delta="1" aria-label="הגדל את הניחוש במעלה אחת" style="min-width:44px;min-height:44px">+</button></div></div>'
          + '<div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-width:44px;min-height:44px">בדוק</button>'
          + '<button type="button" class="bDice" data-roll style="min-width:44px;min-height:44px">🎲 זווית חדשה</button>';
        var ok = box.querySelector('[data-ok]');
        function draw() {
          box.querySelector('[data-apex]').textContent = 'A = ' + apex + '°';
          box.querySelector('[data-guess]').textContent = guess + '°';
          ok.hidden = true;
        }
        box.querySelectorAll('[data-delta]').forEach(function (b) {
          b.addEventListener('click', function () { guess = clamp(guess + Number(b.getAttribute('data-delta')), 0, 90); ctx.sfx('tick'); draw(); });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var answer = (180 - apex) / 2;
          ok.hidden = false;
          if (guess === answer) { ok.textContent = 'נכון! כל זווית בסיס היא ' + answer + '°.'; ok.style.color = GOOD; ctx.sfx('correct'); }
          else { ok.textContent = 'עוד לא. קודם חשב ' + (180 - apex) + '°, ואז חלק בשתיים.'; ok.style.color = BAD; ctx.sfx('error'); }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          apex = 20 + 2 * Math.floor(Math.random() * 41); guess = 0; ctx.sfx('click'); draw();
        });
        draw();
      }
    }
  });
}());
