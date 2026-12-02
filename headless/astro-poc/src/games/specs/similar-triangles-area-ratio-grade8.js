/** יחס שטחים: יחס דמיון k נותן יחס שטחים k², גם במשולשים וגם בצורות אחרות. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function dec(v) { return String(Math.round(v * 100) / 100); }
  function bdi(s) { return '<bdi class="math" dir="ltr">' + s + '</bdi>'; }
  function attrs(el, values) { Object.keys(values).forEach(function (key) { el.setAttribute(key, values[key]); }); }
  function ht(x, y, text) { return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" text-anchor="middle" font-size="14" font-weight="700" fill="' + PAL.ink + '">' + text + '</text>'; }
  function mt(id, x, y, text, colour) { return '<text id="' + id + '" x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" text-anchor="middle" font-size="16" fill="' + (colour || PAL.ink) + '">' + text + '</text>'; }
  function slider(id, label, lo, hi, val) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + val + '" style="cursor:grab"><circle r="32" fill="transparent"/><circle r="9" fill="#fff" stroke="' + PAL.dark + '" stroke-width="4"/></g>';
  }
  function keys(el, lo, hi, step, get, set) {
    el.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (event.key === 'Home') { event.preventDefault(); set(lo); }
      else if (event.key === 'End') { event.preventDefault(); set(hi); }
      else if (delta) { event.preventDefault(); set(get() + delta * step); }
    });
  }
  function control(key, label) {
    return '<div class="unit" dir="ltr"><button type="button" id="' + key + 'Minus" data-key="' + key + '" data-d="-1" aria-label="הקטן את ' + label + '" style="min-width:44px;min-height:44px">−</button>'
      + '<span dir="rtl" style="font:700 13px Heebo,sans-serif">' + label + '</span><bdi class="var math" dir="ltr" data-value="' + key + '" style="min-width:36px" aria-live="polite"></bdi>'
      + '<button type="button" id="' + key + 'Plus" data-key="' + key + '" data-d="1" aria-label="הגדל את ' + label + '" style="min-width:44px;min-height:44px">+</button></div>';
  }
  function wireButtons(box, callback) {
    box.querySelectorAll('[data-d]').forEach(function (b) { b.addEventListener('click', function () { callback(b.getAttribute('data-key'), Number(b.getAttribute('data-d'))); }); });
  }
  function markValue(box, key, text, val, lo, hi) {
    box.querySelector('[data-value="' + key + '"]').textContent = text;
    box.querySelector('#' + key + 'Minus').disabled = val <= lo;
    box.querySelector('#' + key + 'Plus').disabled = val >= hi;
  }

  /* סצנה א: משולשים. k = 1.5 הוא יחס הצלעות 2 : 3 ויחס השטחים 4 : 9. */
  var TRI_SIDE = { 1: '1 : 1', 1.5: '2 : 3', 2: '1 : 2', 2.5: '2 : 5', 3: '1 : 3' };
  var TRI_AREA = { 1: '1 : 1', 1.5: '4 : 9', 2: '1 : 4', 2.5: '4 : 25', 3: '1 : 9' };
  function triangleScene(ctx) {
    var k = 1, completed = false;
    function pts(f) { return '20,285 ' + (20 + 120 * f) + ',285 20,' + (285 - 90 * f); }
    ctx.draw('<polygon id="bigTri" fill="' + PAL.soft + '" fill-opacity=".8" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<polygon points="' + pts(1) + '" fill="' + PAL.warmSoft + '" fill-opacity=".85" stroke="' + PAL.ink + '" stroke-width="2" stroke-dasharray="5 3"/>'
      + '<path d="M20 265 H40 V285" fill="none" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + mt('baseSmall', 80, 304, '4', PAL.ink) + mt('baseBig', 200, 304, '', PAL.dark)
      + slider('triHandle', 'קודקוד המשולש הגדול: חצים למעלה או ימינה מגדילים את יחס הדמיון', 1, 3, k));
    var handle = ctx.el('triHandle');
    var box = ctx.extra('<div class="stepper">' + control('tri', 'יחס הגדלה') + '</div><div class="sceneStrip" style="margin-top:8px"><div><b>יחס הצלעות קטן : גדול</b><bdi class="math" dir="ltr" data-side></bdi></div><div><b>שטחים</b><bdi class="math" dir="ltr" data-areas></bdi></div><div><b>יחס השטחים קטן : גדול</b><bdi class="math" dir="ltr" data-ratio></bdi></div></div>');
    ctx.register('triControls', box);
    function render(acted) {
      attrs(ctx.el('bigTri'), { points: pts(k) });
      attrs(handle, { transform: 'translate(20 ' + (285 - 90 * k) + ')', 'aria-valuenow': k });
      ctx.el('baseBig').setAttribute('x', 20 + 60 * k);
      ctx.el('baseBig').textContent = dec(4 * k);
      markValue(box, 'tri', dec(k), k, 1, 3);
      box.querySelector('[data-side]').textContent = TRI_SIDE[k];
      box.querySelector('[data-areas]').textContent = '6  ,  ' + dec(6 * k * k);
      box.querySelector('[data-ratio]').textContent = TRI_AREA[k];
      ctx.caption(m('k = ' + dec(k) + ' ,  k² = ' + dec(k * k)));
      if (k === 1.5) {
        ctx.note('יחס הצלעות ' + m('2 : 3') + ' נותן יחס שטחים ' + m('4 : 9') + '. הבסיס ' + m('4') + ' נעשה ' + m('6') + ', והשטח ' + m('6') + ' נעשה ' + m('13.5') + '.', 'good');
        if (acted && !completed) { completed = true; ctx.solved(); ctx.sfx('correct'); }
      } else if (k === 1) ctx.note('עכשיו שני המשולשים זהים: יחס צלעות ' + m('1 : 1') + ' ויחס שטחים ' + m('1 : 1') + '. הגדל את המשולש.');
      else ctx.note('יחס הצלעות ' + m(TRI_SIDE[k]) + ' ויחס השטחים ' + m(TRI_AREA[k]) + '. היחס השני הוא הריבוע של הראשון. חפש יחס צלעות ' + m('2 : 3') + '.');
    }
    function setK(val) { k = clamp(Math.round(val * 2) / 2, 1, 3); ctx.sfx('tick'); render(true); }
    wireButtons(box, function (_, d) { setK(k + d * 0.5); });
    keys(handle, 1, 3, 0.5, function () { return k; }, setK);
    ctx.drag(handle, { move: function (x, y) { setK((285 - y) / 90); } });
    render(false);
  }

  /* סצנה ב: מלבן, צורה שאינה משולש. מהשטח הנתון 54 מוצאים את k בשורש. */
  function rectScene(ctx) {
    var k = 1, completed = false;
    ctx.draw('<rect id="bigRect" x="20" fill="' + PAL.soft + '" fill-opacity=".8" stroke="' + PAL.main + '" stroke-width="3"/>'
      + '<rect x="20" y="194" width="84" height="56" fill="' + PAL.warmSoft + '" fill-opacity=".85" stroke="' + PAL.ink + '" stroke-width="2" stroke-dasharray="5 3"/>'
      + mt('rectBase', 62, 272, '3', PAL.ink) + mt('rectBaseBig', 62, 272, '', PAL.dark)
      + slider('rectHandle', 'פינת המלבן הגדול: חצים למעלה או ימינה מגדילים את יחס הדמיון', 1, 4, k));
    var handle = ctx.el('rectHandle');
    var box = ctx.extra('<div class="stepper">' + control('rect', 'יחס הדמיון') + '</div><div class="sceneStrip" style="margin-top:8px"><div><b>היקף וכמה פעמים גדל</b><bdi class="math" dir="ltr" data-per></bdi></div><div><b>שטח וכמה פעמים גדל</b><bdi class="math" dir="ltr" data-area></bdi></div></div>');
    ctx.register('rectControls', box);
    function render(acted) {
      attrs(ctx.el('bigRect'), { y: 250 - 56 * k, width: 84 * k, height: 56 * k });
      attrs(handle, { transform: 'translate(' + (20 + 84 * k) + ' ' + (250 - 56 * k) + ')', 'aria-valuenow': k });
      ctx.el('rectBaseBig').setAttribute('x', 20 + 42 * k);
      ctx.el('rectBaseBig').textContent = k === 1 ? '' : String(3 * k);
      ctx.el('rectBase').setAttribute('x', k === 1 ? 62 : 38);
      markValue(box, 'rect', String(k), k, 1, 4);
      box.querySelector('[data-per]').textContent = '10 → ' + (10 * k) + ' ,  פי ' + k;
      box.querySelector('[data-area]').textContent = '6 → ' + (6 * k * k) + ' ,  פי ' + (k * k);
      ctx.caption(m('6 · ' + k + '² = ' + (6 * k * k)));
      if (k === 3) {
        ctx.note('שטח ' + m('54') + ' הוא פי ' + m('54 ÷ 6 = 9') + ' מהמקור. השורש של ' + m('9') + ' הוא ' + m('3') + ', ולכן הצלעות והיקף פי ' + m('3') + '. היקף ' + m('30') + ', שטח ' + m('54') + '.', 'good');
        if (acted && !completed) { completed = true; ctx.solved(); ctx.sfx('correct'); }
      } else ctx.note('המלבן הקטן הוא ' + m('3 × 2') + ' ושטחו ' + m('6') + '. מצא יחס דמיון שנותן שטח ' + m('54') + ': קודם חלק ' + m('54 ÷ 6') + ', ואחר כך הוצא שורש. עכשיו השטח ' + m(String(6 * k * k)) + '.');
    }
    function setK(val) { k = clamp(Math.round(val), 1, 4); ctx.sfx('tick'); render(true); }
    wireButtons(box, function (_, d) { setK(k + d); });
    keys(handle, 1, 4, 1, function () { return k; }, setK);
    ctx.drag(handle, { move: function (x, y) { setK(((x - 20) / 84 + (250 - y) / 56) / 2); } });
    render(false);
  }

  var steps = [
    {
      mode: 'intro', tA: 'כשהצורה גדלה, השטח גדל יותר', sub: 'יחס הצלעות הוא k. מה קורה ליחס השטחים?',
      tip: 'שלום, אני אליהו. נשווה צלעות, היקפים ושטחים של צורות דומות. אפשר לפעול בגרירה, בכפתורי הפלוס והמינוס, או במקלדת.',
      emoji: '📐', eq: m('k → k²'), note: 'יחס צלעות ' + m('k') + ' נותן יחס היקפים ' + m('k') + ' ויחס שטחים ' + m('k²') + '. זה נכון לכל שתי צורות דומות, לא רק למשולשים.', cue: 'מוכן להשוות שטחים?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'משולשים ביחס שניים לשלושה', sub: 'שנה את ההגדלה בגרירת הקודקוד, בכפתורי הפלוס והמינוס, או במקלדת עם חיצים. מצא יחס צלעות ' + m('2 : 3') + ' והסתכל על יחס השטחים.',
      tip: 'הבסיסים ' + m('4') + ' ו־' + m('6') + ' הם בדיוק ביחס ' + m('2 : 3') + '. בדוק מה היחס בין השטחים.', aspect: [402, 320],
      alt: 'משולש ישר זווית קטן עם ניצבים ארבעה ושלושה, ומשולש גדול דומה לו עם אותו קודקוד זווית ישרה וקודקוד עליון נגיש להגדלה',
      cue: 'מצא יחס צלעות שניים לשלושה', cueDone: 'יחס שטחים ארבעה לתשעה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'triControls', text: 'לחץ על הפלוס עד שהבסיס הגדול יהיה שש.' }, setup: triangleScene
    },
    {
      mode: 'quiz', tA: 'שטח מתוך יחס דמיון', sub: 'יחס הדמיון בין שני משולשים הוא ' + m('2 : 3') + '. שטח המשולש הקטן ' + m('20') + ' סמ״ר. מה שטח המשולש הגדול?',
      tip: 'יחס השטחים הוא ריבוע יחס הצלעות: ' + m('4 : 9') + '. הגדול גדול מהקטן.', btn: 'המשך ←', win: 'נכון. השטחים ביחס ארבעה לתשעה.', wrongSay: 'כתוב את יחס השטחים כריבוע של יחס הצלעות, והקטן חייב להיות קטן.',
      opts: [
        { t: m('45') + ' סמ״ר', c: true, f: 'נכון: יחס השטחים ' + m('4 : 9') + '. ' + m('20 ÷ 4 = 5') + ' ואז ' + m('5 · 9 = 45') + '.' },
        { t: m('30') + ' סמ״ר', f: 'הכפלת ב־' + m('1.5') + ', יחס הצלעות, ושכחת את הריבוע. השטח גדל פי ' + m('2.25') + '.' },
        { t: m('80') + ' סמ״ר', f: 'הכפלת ב־' + m('4') + ', שהוא רק הריבוע של ' + m('2') + '. צריך את ' + m('4 : 9') + ': גם לחלק ב־' + m('4') + ' וגם לכפול ב־' + m('9') + '.' },
        { t: m('13.3') + ' סמ״ר', f: 'כפלת ב־' + m('2 ÷ 3') + ' וההיפך מההגדלה: קיבלת שטח קטן מ־' + m('20') + '. המשולש הגדול חייב להיות בעל שטח גדול יותר.' }
      ], hints: ['הצלעות ביחס ' + m('2 : 3') + '. מה יחס השטחים?', m('2² : 3² = 4 : 9') + '. כמה שווה חלק אחד?', m('20 ÷ 4 = 5') + ' לכל חלק. כפול ' + m('9') + ' חלקים.']
    },
    {
      mode: 'quiz', tA: 'יחס אחד לשלושה', sub: 'יחס הדמיון הוא ' + m('1 : 3') + '. שטח המשולש הקטן ' + m('7') + ' סמ״ר. מה שטח הגדול?',
      tip: 'שלוש הוא יחס הצלעות. מה צריך לעשות בו לפני שמכפילים בשטח?', btn: 'המשך ←', win: 'נכון. פי תשע, לא פי שלוש.', wrongSay: 'שטח הוא שני ממדים, ולכן הכופל הוא הריבוע של יחס הדמיון.',
      opts: [
        { t: m('21') + ' סמ״ר', f: 'כפלת ב־' + m('3') + ' כמו בצלע. שטח כופלים ב־' + m('3² = 9') + '.' },
        { t: m('49') + ' סמ״ר', f: 'העלית את שטח המקור בריבוע: ' + m('7²') + '. בריבוע מעלים את יחס הדמיון ולא את השטח.' },
        { t: m('63') + ' סמ״ר', c: true, f: 'נכון: ' + m('7 · 3² = 7 · 9 = 63') + ' סמ״ר.' },
        { t: m('10') + ' סמ״ר', f: 'חיברת ' + m('7 + 3') + '. יחס דמיון הוא כופל, לא תוספת.' }
      ], hints: ['מה כופל את הצלעות? ומה כופל את השטח?', 'חשב ' + m('3²') + '.', m('7 · 9') + '.']
    },
    {
      mode: 'scene', tA: 'מלבן הוא לא משולש', sub: 'המלבן הקטן ' + m('3 × 2') + ' ושטחו ' + m('6') + '. קבע יחס דמיון בגרירה, בכפתורי הפלוס והמינוס או במקלדת, כך ששטח הגדול יהיה ' + m('54') + '. מצא קודם איזה מספר בריבוע נותן ' + m('9') + '.',
      tip: 'הכלל זהה בכל צורה דומה: חלק את השטחים, ואז הוצא שורש. ההיקף גדל רק פי ' + m('k') + '.', aspect: [402, 290],
      alt: 'מלבן קטן שמידותיו שלוש על שתיים, ומלבן גדול דומה לו עם אותה פינה תחתונה ופינה עליונה נגישה לשינוי יחס הדמיון',
      cue: 'קבע יחס דמיון שנותן שטח חמישים וארבע', cueDone: 'שטח חמישים וארבע, היקף שלושים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'rectControls', text: 'חלק חמישים וארבע בשש, ואז חפש שורש. נסה שלוש.' }, setup: rectScene
    },
    {
      mode: 'quiz', tA: 'הכיוון ההפוך: שורש', sub: 'יחס השטחים של שתי צורות דומות הוא ' + m('4 : 25') + '. מה יחס הצלעות?',
      tip: 'שטחים הם ריבוע של הצלעות, ולכן הצלעות הן השורש של השטחים. שורש על שני המספרים.', btn: 'המשך ←', win: 'נכון. שורש על שני האגפים.', wrongSay: 'חפש מספר שאם מעלים אותו בריבוע מקבלים את היחס הנתון.',
      opts: [
        { t: m('2 : 5'), c: true, f: 'נכון: ' + m('√4 = 2') + ' ו־' + m('√25 = 5') + ', ולכן ' + m('2 : 5') + '. בדיקה: ' + m('2² : 5² = 4 : 25') + '.' },
        { t: m('4 : 25'), f: 'זה יחס השטחים עצמו. יחס הצלעות קטן ממנו: צריך להוציא שורש.' },
        { t: m('16 : 625'), f: 'העלית בריבוע במקום להוציא שורש, וקיבלת ' + m('4² : 25²') + '. כיוון ההפוך מהנדרש.' },
        { t: m('2 : 25'), f: 'הוצאת שורש רק מהמספר הראשון. שורש חייב לפעול על שני המספרים: ' + m('√25 = 5') + '.' }
      ], hints: ['איזה מספר בריבוע נותן ' + m('4') + '? ואיזה נותן ' + m('25') + '?', m('2 · 2 = 4') + ' ו־' + m('5 · 5 = 25') + '.', 'בדוק: ' + m('2² : 5²') + ' צריך לתת את היחס הנתון.']
    },
    {
      mode: 'quiz', tA: 'מההיקף אל הצלע', sub: 'ההיקפים של שני משולשים דומים הם ' + m('12') + ' ס״מ ו־' + m('30') + ' ס״מ. צלע במשולש הקטן היא ' + m('4') + ' ס״מ. מה הצלע המתאימה בגדול?',
      tip: 'יחס ההיקפים שווה ליחס הצלעות, בלי ריבוע. מצא אותו קודם.', btn: 'המשך ←', win: 'נכון. ההיקף והצלעות גדלים באותו יחס.', wrongSay: 'חלק את ההיקף הגדול בקטן, והשתמש בתוצאה ככופל לצלע.',
      opts: [
        { t: m('22') + ' ס״מ', f: 'הוספת את הפרש ההיקפים ' + m('30 − 12 = 18') + ' לצלע. בדמיון משתמשים בכופל, לא בהפרש.' },
        { t: m('25') + ' ס״מ', f: 'השתמשת בכופל ' + m('6.25') + ', שהוא יחס השטחים ' + m('2.5²') + '. צלע גדלה רק פי ' + m('2.5') + '.' },
        { t: m('8') + ' ס״מ', f: 'כפלת פי ' + m('2') + ', אבל יחס ההיקפים הוא ' + m('30 ÷ 12 = 2.5') + '.' },
        { t: m('10') + ' ס״מ', c: true, f: 'נכון: ' + m('k = 30 ÷ 12 = 2.5') + ', והצלע המתאימה ' + m('4 · 2.5 = 10') + ' ס״מ.' }
      ], hints: ['מצא את היחס בין ההיקף הגדול לקטן.', 'חלק ' + m('30') + ' ב־' + m('12') + '.', 'הכופל הוא ' + m('2.5') + '. הכפל בו את הצלע ' + m('4') + '.']
    },
    {
      mode: 'quiz', tA: 'מההיקפים אל השטחים', sub: 'שני משושים דומים. יחס ההיקפים שלהם הוא ' + m('3 : 5') + '. שטח המשושה הקטן ' + m('36') + ' סמ״ר. מה שטח המשושה הגדול?',
      tip: 'יחס ההיקפים הוא יחס הצלעות. יחס השטחים הוא הריבוע שלו.', btn: 'לסיכום ←', win: 'מעולה. מההיקף עוברים לריבוע כדי להגיע לשטח.', wrongSay: 'שלב שני צעדים: קודם מצא את יחס הצלעות מההיקפים, אחר כך העלה אותו בריבוע.',
      opts: [
        { t: m('60') + ' סמ״ר', f: 'כפלת ב־' + m('5 ÷ 3') + ', יחס ההיקפים, ושכחת שבשטח צריך ריבוע: ' + m('25 : 9') + '.' },
        { t: m('180') + ' סמ״ר', f: 'כפלת ב־' + m('5') + ' בלבד. יחס השטחים הוא ' + m('3² : 5² = 9 : 25') + ', לא ' + m('3 : 5') + ' כפול חלק אחד.' },
        { t: m('100') + ' סמ״ר', c: true, f: 'נכון: ' + m('9 : 25') + ', חלק אחד הוא ' + m('36 ÷ 9 = 4') + ', והגדול ' + m('4 · 25 = 100') + ' סמ״ר.' },
        { t: m('21.6') + ' סמ״ר', f: 'כפלת ב־' + m('3 ÷ 5') + ' וקיבלת שטח קטן מהמקור. המשושה הגדול חייב להיות בעל שטח גדול יותר.' }
      ], hints: ['היקפים וצלעות גדלים באותו יחס. מה יחס השטחים?', m('3² : 5² = 9 : 25') + '.', m('36 ÷ 9 = 4') + ' לכל חלק. כמה חלקים לגדול?']
    },
    {
      mode: 'finish', tA: 'סיימת את יחס השטחים', sub: 'עכשיו אתה יודע להבדיל בין יחס הצלעות, יחס ההיקפים ויחס השטחים.',
      tip: 'כל הכבוד. אם הצלעות ביחס k, ההיקפים ביחס k והשטחים ביחס k². כדי לחזור מהשטחים אל הצלעות מוציאים שורש.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'צלעות והיקפים ביחס k, שטחים ביחס k². מיחס שטחים חוזרים אל יחס צלעות בעזרת שורש, בכל צורה דומה.',
      formula: 'צלעות והיקף ' + m('k') + ' · שטח ' + m('k²') + ' · חזרה ' + m('√')
    }
  ];

  /* בונוס: חמישה תרגילים עם כפתורי בחירה, בלי גרירה. */
  var EXERCISES = [
    { q: 'יחס הדמיון בין שני מצולעים הוא ' + bdi('2 : 5') + '. שטח הקטן ' + bdi('8') + ' סמ״ר. מה שטח הגדול?', opts: ['50', '20', '100', '3.2'], ok: 0, form: '8 ÷ 4 = 2 ,  2 · 25 = 50' },
    { q: 'שני עיגולים: רדיוס ' + bdi('3') + ' ורדיוס ' + bdi('6') + '. שטח הקטן ' + bdi('9π') + '. מה שטח הגדול?', opts: ['18π', '36π', '81π', '12π'], ok: 1, form: '9π · 2² = 36π' },
    { q: 'יחס השטחים הוא ' + bdi('9 : 49') + '. מה יחס הצלעות?', opts: ['9 : 49', '81 : 2401', '3 : 49', '3 : 7'], ok: 3, form: '√9 : √49 = 3 : 7' },
    { q: 'יחס ההיקפים ' + bdi('10 : 15') + '. שטח הקטן ' + bdi('16') + ' סמ״ר. מה שטח הגדול?', opts: ['24', '21', '36', '54'], ok: 2, form: 'k = 1.5 ,  16 · 1.5² = 36' },
    { q: 'שטח צורה קטנה ' + bdi('3') + ' ושל הדומה לה ' + bdi('75') + '. כמה פעמים גדולות הצלעות?', opts: ['25', '5', '15', '72'], ok: 1, form: '75 ÷ 3 = 25 ,  √25 = 5' }
  ];
  var WHY = [
    ['נכון.', 'כפלת ב־' + bdi('2.5') + ', יחס הצלעות, ושכחת את הריבוע.', 'כפלת ב־' + bdi('25 ÷ 2') + '. צריך לחלק ב־' + bdi('4') + ', שהוא ' + bdi('2²') + '.', 'כפלת ב־' + bdi('0.4') + ', היפוך שמקטין את השטח.'],
    ['הכפלת ב־' + bdi('2') + ' בלבד, כמו ברדיוס. השטח גדל פי ' + bdi('4') + '.', 'נכון.', 'הכפלת ב־' + bdi('9') + ', כלומר העלית את ' + bdi('9π') + ' בריבוע במקום את יחס הרדיוסים.', 'חיברת ' + bdi('3π') + ' לשטח. יחס הוא כופל.'],
    ['זה יחס השטחים עצמו.', 'העלית בריבוע במקום שורש.', 'שורש רק למספר אחד.', 'נכון.'],
    ['כפלת ב־' + bdi('1.5') + ' בלי ריבוע.', 'חיברת ' + bdi('5') + ' לשטח.', 'נכון.', 'כפלת ב־' + bdi('1.5³') + ', כמו בנפח.'],
    ['זה יחס השטחים, בלי שורש.', 'נכון.', 'זה ' + bdi('75 ÷ 5') + ' ולא שורש.', 'זה הפרש בין השטחים, לא יחס.']
  ];

  window.NoamGame.boot({
    slug: 'similar-triangles-area-ratio-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'שטח מיחס דמיון', math: '20 · 9 ÷ 4 = 45' },
      { step: 3, name: 'יחס אחד לשלושה', math: '7 · 3² = 63' },
      { step: 5, name: 'שורש מיחס שטחים', math: '√4 : √25 = 2 : 5' },
      { step: 6, name: 'יחס היקפים וצלע', math: '4 · 2.5 = 10' },
      { step: 7, name: 'מהיקפים אל שטחים', math: '36 · 25 ÷ 9 = 100' }
    ],
    bonus: {
      label: 'חמישה תרגילי שטחים', closeLabel: 'סגור את התרגילים', hint: 'בחר תשובה בכפתור או במקלדת, חמישה תרגילים על שטחים, צורות ושורש.',
      setup: function (box, ctx) {
        var index = 0, score = 0, answered = false;
        box.innerHTML = '<div class="bTitle">חמישה תרגילי שטחים</div><div class="bSub" data-question></div>'
          + '<div data-opts style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"></div>'
          + '<div class="bForms" data-form hidden></div><div class="bOk" data-result role="status" hidden></div>'
          + '<button type="button" class="bDice" data-next style="min-height:44px;min-width:44px" hidden>התרגיל הבא ←</button>';
        function show() {
          var ex = EXERCISES[index], optsBox = box.querySelector('[data-opts]');
          answered = false;
          box.querySelector('[data-question]').innerHTML = 'תרגיל ' + bdi(String(index + 1)) + ' מתוך ' + bdi('5') + ': ' + ex.q;
          optsBox.innerHTML = '';
          ex.opts.forEach(function (text, i) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'bDice'; b.style.minHeight = '44px'; b.style.minWidth = '64px';
            b.innerHTML = bdi(text);
            b.addEventListener('click', function () { choose(i, b); });
            optsBox.appendChild(b);
          });
          box.querySelector('[data-result]').hidden = true;
          box.querySelector('[data-form]').hidden = true;
          box.querySelector('[data-next]').hidden = true;
        }
        function choose(i, b) {
          var ex = EXERCISES[index], res = box.querySelector('[data-result]');
          if (answered) return;
          res.hidden = false;
          if (i === ex.ok) {
            answered = true; score += 1;
            res.textContent = 'נכון! ' + (index === 4 ? 'סיימת: ' + score + ' מתוך 5.' : '');
            res.style.color = PAL.good;
            box.querySelector('[data-form]').hidden = false;
            box.querySelector('[data-form]').innerHTML = bdi(ex.form);
            var nx = box.querySelector('[data-next]');
            nx.hidden = false;
            nx.textContent = index === 4 ? 'מההתחלה ↻' : 'התרגיל הבא ←';
            ctx.sfx('correct');
          } else {
            b.disabled = true;
            res.innerHTML = 'נסה שוב: ' + WHY[index][i];
            res.style.color = '#b91c1c';
            ctx.sfx('error');
          }
        }
        box.querySelector('[data-next]').addEventListener('click', function () {
          index = index === 4 ? 0 : index + 1;
          if (index === 0) score = 0;
          ctx.sfx('click');
          show();
        });
        show();
      }
    }
  });
}());
