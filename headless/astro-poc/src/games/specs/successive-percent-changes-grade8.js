/** שינויים עוקבים לכיתה ח׳: בסיס מתעדכן, מכפיל כולל, שינוי חסר וחזרה להתחלה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var MUTED = '#475569', BAD = '#b91c1c';
  var HOW = ' בגרירה, בכפתורי המסך או במקלדת (Tab, חיצים, Home ו־End).';
  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function roundTo(value, places) { var f = Math.pow(10, places); return Math.round(value * f) / f; }
  function num(value, places) {
    var clean = roundTo(value, places === undefined ? 2 : places);
    return clean < 0 ? '−' + Math.abs(clean) : String(clean);
  }
  function signed(value) { return (value > 0 ? '+' : '') + num(value); }
  function bdi(text) { return '<bdi class="math" dir="ltr">' + text + '</bdi>'; }
  function mathSvg(id, x, y, text, size, colour) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="14" font-weight="700" fill="' + MUTED + '">' + text + '</text>';
  }
  function barMarkup(id, y, width, colour) {
    return '<rect id="' + id + '" x="50" y="' + y + '" width="' + width + '" height="24" rx="5" fill="' + colour + '"/>';
  }
  function ruler(baseWidth, y, top) {
    var out = '<line x1="50" y1="' + y + '" x2="' + (50 + baseWidth * 2) + '" y2="' + y + '" stroke="' + PAL.ink + '" stroke-width="2"/>';
    for (var tick = 0; tick <= 200; tick += 50) {
      var xpos = 50 + baseWidth * tick / 100;
      out += '<line x1="' + xpos + '" y1="' + (y - 5) + '" x2="' + xpos + '" y2="' + (y + 5) + '" stroke="' + PAL.ink + '"/>'
        + mathSvg('', xpos, y + 23, tick + '%', 13, tick === 100 ? PAL.dark : MUTED);
    }
    return out + '<line x1="' + (50 + baseWidth) + '" y1="' + top + '" x2="' + (50 + baseWidth) + '" y2="' + y + '" stroke="' + PAL.dark + '" stroke-width="2" stroke-dasharray="5 4"/>';
  }
  function handleMarkup(id, label, value, colour) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="-50" aria-valuemax="50" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="32" fill="transparent"/><circle r="9" fill="#ffffff" stroke="' + colour + '" stroke-width="4"/></g>';
  }
  function bindKeys(handle, getValue, setValue) {
    handle.addEventListener('keydown', function (event) {
      var delta = 0;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') delta = 5;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') delta = -5;
      else if (event.key === 'Home') { event.preventDefault(); setValue(-50); return; }
      else if (event.key === 'End') { event.preventDefault(); setValue(50); return; }
      else return;
      event.preventDefault(); setValue(getValue() + delta);
    });
  }
  function putHandle(handle, x, y, value, suffix) {
    handle.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    handle.setAttribute('aria-valuenow', value);
    handle.setAttribute('aria-valuetext', m(signed(value) + '%') + suffix);
  }
  function stepButton(key, delta, label) {
    return '<button type="button" data-key="' + key + '" data-delta="' + delta + '" style="min-height:44px;min-width:44px;flex-shrink:0" aria-label="' + (delta < 0 ? 'הקטן' : 'הגדל') + ' את ' + label + ' ב־' + Math.abs(delta) + ' נקודות אחוז">' + signed(delta) + '</button>';
  }
  function stepperMarkup(key, label, deltas, suffix) {
    return '<div class="stepper" dir="ltr" style="margin-top:8px"><div class="unit" dir="ltr" style="padding:6px;gap:5px;max-width:100%;flex-wrap:wrap;justify-content:center">'
      + '<span dir="rtl" style="font:700 12px Heebo,sans-serif;flex-basis:100%;text-align:center">' + label + '</span>'
      + deltas.filter(function (d) { return d < 0; }).map(function (d) { return stepButton(key, d, label); }).join('')
      + '<bdi class="var math" dir="ltr" data-value="' + key + '" style="min-width:52px" aria-live="polite"></bdi>'
      + deltas.filter(function (d) { return d > 0; }).map(function (d) { return stepButton(key, d, label); }).join('') + '</div></div>';
  }
  function bindButtons(box, setter) {
    box.querySelectorAll('[data-delta]').forEach(function (node) {
      node.addEventListener('click', function () { setter(node.getAttribute('data-key'), Number(node.getAttribute('data-delta'))); });
    });
  }
  function award(ctx) { ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }

  /** סצנת שני שינויים עם שתי ידיות; cfg קובע בסיס, תנאי מוכנות, מסיחים ומשוב. */
  function chainScene(ctx, cfg) {
    var base = cfg.base, first = 0, second = 0, completed = false, acted = false;
    ctx.draw(hebSvg(201, 25, 'המחיר ההתחלתי') + barMarkup('originalBar', 44, 130, PAL.line) + mathSvg('', 201, 82, String(base), 18)
      + hebSvg(201, 106, 'אחרי השינוי הראשון') + barMarkup('firstBar', 128, 130, PAL.main) + mathSvg('firstPrice', 201, 179, '', 18)
      + hebSvg(201, 203, 'אחרי השינוי השני') + barMarkup('secondBar', 225, 130, PAL.good) + mathSvg('secondPrice', 201, 276, '', 18)
      + ruler(130, 297, 37)
      + handleMarkup('firstHandle', 'השינוי הראשון באחוזים; בגרירה, בכפתורים או בחיצים בצעדים של חמש נקודות אחוז', 0, PAL.main)
      + handleMarkup('secondHandle', 'השינוי השני באחוזים; בגרירה, בכפתורים או בחיצים בצעדים של חמש נקודות אחוז', 0, PAL.good));
    var firstHandle = ctx.el('firstHandle'), secondHandle = ctx.el('secondHandle');
    var box = ctx.extra('<div class="sceneStrip"><b>' + cfg.task + '</b><div data-table aria-live="polite"></div><div data-explain></div></div>'
      + stepperMarkup('p1', 'שינוי ראשון', [-10, -5, 5, 10]) + stepperMarkup('p2', 'שינוי שני', [-10, -5, 5, 10]));
    ctx.register('controls', box);
    var explainNode = box.querySelector('[data-explain]'), explainMode = '';
    (cfg.toggles || []).forEach(function (toggle) {
      ctx.button(toggle.label, function (b) {
        explainMode = toggle.key;
        ctx.sfx('click');
        b.parentNode.querySelectorAll('[data-toggle]').forEach(function (other) { other.setAttribute('aria-pressed', other === b ? 'true' : 'false'); });
        update(false);
      }, { id: 'toggle' + toggle.key, ghost: true }).setAttribute('data-toggle', toggle.key);
    });
    cfg.choices.forEach(function (choice, index) {
      ctx.button(choice.t, function () {
        if (!cfg.ready(first, second, acted)) { ctx.sfx('error'); ctx.note(cfg.notReady, ''); return; }
        if (choice.c) {
          ctx.note(choice.f, 'good');
          if (!completed) { completed = true; award(ctx); }
        } else { ctx.sfx('error'); ctx.note(choice.f); }
      }, { id: cfg.id + 'Choice' + index, ghost: true });
    });
    function update(didAct) {
      if (didAct) acted = true;
      var m1 = roundTo(1 + first / 100, 4), m2 = roundTo(1 + second / 100, 4), total = roundTo(m1 * m2, 4);
      var v1 = roundTo(base * m1, 2), v2 = roundTo(base * m1 * m2, 2), change = roundTo((total - 1) * 100, 2);
      ctx.el('firstBar').setAttribute('width', 130 * m1);
      ctx.el('secondBar').setAttribute('width', 130 * total);
      ctx.el('firstPrice').textContent = num(v1);
      ctx.el('secondPrice').textContent = num(v2);
      putHandle(firstHandle, 50 + 130 * m1, 140, first, ' בשינוי הראשון');
      putHandle(secondHandle, 50 + 130 * total, 237, second, ' בשינוי השני');
      box.querySelector('[data-value="p1"]').textContent = signed(first) + '%';
      box.querySelector('[data-value="p2"]').textContent = signed(second) + '%';
      var line = bdi(base + ' → ' + num(v1) + ' → ' + num(v2));
      line += '<br>' + bdi(num(m1, 4) + ' × ' + num(m2, 4) + ' = ' + num(total, 4));
      line += '<br>שינוי כולל: ' + bdi(signed(change) + '%');
      if (second !== 0) line += '<br>' + bdi(Math.abs(second) + '%') + ' מתוך ' + bdi(num(v1)) + ' הם ' + bdi(num(roundTo(v1 * Math.abs(second) / 100, 2)));
      box.querySelector('[data-table]').innerHTML = line;
      explainNode.innerHTML = explainMode ? cfg.explain(explainMode, base, first, second, v1, v2, m1, m2, total) : '';
      ctx.caption(m(num(m1, 4) + ' × ' + num(m2, 4) + ' = ' + num(total, 4)));
      cfg.note(ctx, first, second, didAct);
    }
    function setChange(key, value) {
      var clean = clamp(Math.round(value / 5) * 5, -50, 50);
      if (key === 'p1') first = clean; else second = clean;
      ctx.sfx('tick'); update(true);
    }
    bindButtons(box, function (key, delta) { setChange(key, (key === 'p1' ? first : second) + delta); });
    bindKeys(firstHandle, function () { return first; }, function (v) { setChange('p1', v); });
    bindKeys(secondHandle, function () { return second; }, function (v) { setChange('p2', v); });
    ctx.drag(firstHandle, { move: function (x) { first = clamp(Math.round(((x - 50) / 130 - 1) * 20) * 5, -50, 50); update(false); }, end: function () { update(true); } });
    ctx.drag(secondHandle, { move: function (x) { second = clamp(Math.round((((x - 50) / 130) / (1 + first / 100) - 1) * 20) * 5, -50, 50); update(false); }, end: function () { update(true); } });
    update(false);
  }

  function baseScene(ctx) {
    chainScene(ctx, {
      base: 200, id: 'base',
      task: 'הגדירו ירידה של ' + m('20%') + ' ואחריה עלייה של ' + m('20%') + ', ואז בחרו הסבר.',
      notReady: 'קודם הגדירו ירידה של ' + m('20%') + ' בשינוי הראשון ועלייה של ' + m('20%') + ' בשני, ואז בחרו הסבר.',
      ready: function (a, b, acted) { return acted && a === -20 && b === 20; },
      choices: [
        { t: 'הבסיס השני הוא ' + m('200'), f: 'לא: אחרי הירידה המחיר הוא ' + m('160') + ', והעלייה השנייה מחושבת ממנו. ראו את הטבלה: ' + m('200 → 160 → 192') + '.' },
        { t: 'הבסיס השני הוא ' + m('160'), c: true, f: 'נכון: ' + m('20%') + ' מתוך ' + m('160') + ' הם ' + m('32') + ', לכן ' + m('160 + 32 = 192') + '. המכפיל הכולל ' + m('0.8 × 1.2 = 0.96') + ': ירידה כוללת של ' + m('4%') + '.' },
        { t: 'האחוז השני הוא ' + m('4%'), f: m('4%') + ' הוא השינוי הכולל, לא השינוי השני. השינוי השני הוא ' + m('20%') + ' מתוך ' + m('160') + '.' },
        { t: 'נוספו ' + m('20') + ' שקלים', f: m('20') + ' הוא אחוז ולא סכום קבוע. העלייה בשקלים היא ' + m('32') + ' כי הבסיס הוא ' + m('160') + '.' }
      ],
      toggles: [{ key: 'm', label: 'הצג מכפילים' }],
      explain: function (mode, base, a, b, v1, v2, m1, m2, total) {
        return 'המכפיל הכולל: ' + bdi(num(m1, 4) + ' × ' + num(m2, 4) + ' = ' + num(total, 4)) + '; המחיר: ' + bdi(base + ' × ' + num(total, 4) + ' = ' + num(v2));
      },
      note: function (ctx, a, b) {
        if (a === -20 && b === 20) ctx.note('המחיר ' + m('192') + ' ולא ' + m('200') + '. מה הבסיס של השינוי השני? בחרו הסבר.', 'good');
        else if (a === 20 && b === -20) ctx.note('גם כאן ' + m('1.2 × 0.8 = 0.96') + ', אבל המשימה מתחילה בירידה: הגדירו ' + m('−20%') + ' ואחריה ' + m('+20%') + '.');
        else ctx.note('קבעו שינוי ראשון ' + m('−20%') + ' ושינוי שני ' + m('+20%') + ', וצפו בבסיס של כל שלב.');
      }
    });
  }

  function returnScene(ctx) {
    chainScene(ctx, {
      base: 100, id: 'back',
      task: 'הגדירו עלייה של ' + m('25%') + ' וירידה של ' + m('20%') + ', ואז בחרו את החישוב שמוצא את מכפיל הירידה.',
      notReady: 'קודם הגדירו ' + m('+25%') + ' בשינוי הראשון ו־' + m('−20%') + ' בשני. אחר כך בחרו את החישוב.',
      ready: function (a, b, acted) { return acted && a === 25 && b === -20; },
      choices: [
        { t: m('100 ÷ 125 = 0.8'), c: true, f: 'נכון: כדי לחזור מ־' + m('125') + ' ל־' + m('100') + ' מחלקים את הסוף בערך הביניים. המכפיל ' + m('0.8') + ' הוא ירידה של ' + m('20%') + '.' },
        { t: m('125 ÷ 100 = 1.25'), f: 'זה הכיוון ההפוך: ' + m('1.25') + ' הוא מכפיל העלייה. הירידה צריכה מכפיל קטן מ־' + m('1') + '.' },
        { t: m('25 ÷ 100 = 0.25'), f: m('0.25') + ' הוא יחס התוספת המקורית, לא מכפיל הירידה. הירידה נמדדת מתוך ' + m('125') + '.' },
        { t: m('100 − 25 = 75'), f: 'חיסור שקלים אינו מכפיל. צריך יחס בין הסוף לערך הביניים: ' + m('100 ÷ 125') + '.' }
      ],
      toggles: [{ key: 'm', label: 'הצג מכפילים' }, { key: 'd', label: 'הצג חלוקה' }],
      explain: function (mode, base, a, b, v1, v2, m1, m2, total) {
        if (mode === 'd') return 'חלוקה: ' + bdi(num(base) + ' ÷ ' + num(v1) + ' = ' + num(roundTo(base / v1, 4), 4)) + ' (סוף חלקי ערך הביניים)';
        return 'מכפילים: ' + bdi(num(m1, 4) + ' × ' + num(m2, 4) + ' = ' + num(total, 4)) + '. לחזרה להתחלה צריך מכפלה ' + bdi('1');
      },
      note: function (ctx, a, b) {
        if (a === 25 && b === -25) ctx.note('המחיר ' + m('93.75') + ' ולא ' + m('100') + ': הירידה של ' + m('25%') + ' נלקחת מהבסיס ' + m('125') + '.');
        else if (a === 25 && b === -20) ctx.note('חזרתם בדיוק ל־' + m('100') + '. עכשיו בחרו איזה חישוב מוצא את המכפיל השני.', 'good');
        else ctx.note('קבעו עלייה של ' + m('25%') + ' ומצאו ירידה שמחזירה בדיוק ל־' + m('100') + '.');
      }
    });
  }

  function swapScene(ctx) {
    var swapped = false, shown = false, completed = false;
    var A = [200, 160, 192], B = [200, 240, 192];
    function rows(label, y, vals, id) {
      var out = hebSvg(201, y - 8, label);
      vals.forEach(function (v, i) {
        out += '<rect class="' + id + '" x="50" y="' + (y + i * 30) + '" width="' + (v * 1.2) + '" height="24" rx="5" fill="' + (i === 2 ? PAL.good : PAL.main) + '"/>'
          + mathSvg('', 50 + v * 1.2 + 34, y + i * 30 + 18, String(v), 15);
      });
      return out;
    }
    ctx.draw('<g id="rowA">' + rows('מסלול א׳: ירידה ואז עלייה', 30, A, 'ra') + '</g><g id="rowB">' + rows('מסלול ב׳: עלייה ואז ירידה', 160, B, 'rb') + '</g>');
    var box = ctx.extra('<div class="sceneStrip"><b>אותם שני שינויים בשני סדרים</b>'
      + '<div data-a style="margin-top:6px"></div><div data-b style="margin-top:6px"></div></div>');
    ctx.register('controls', box);
    function update() {
      ctx.el('rowA').setAttribute('opacity', swapped ? '.35' : '1');
      ctx.el('rowB').setAttribute('opacity', swapped ? '1' : '.35');
      box.querySelector('[data-a]').innerHTML = 'מסלול א׳: ' + bdi('200 × 0.8 = 160, 160 × 1.2 = 192');
      box.querySelector('[data-b]').innerHTML = 'מסלול ב׳: ' + bdi('200 × 1.2 = 240, 240 × 0.8 = 192');
      ctx.caption(m('0.8 × 1.2 = 1.2 × 0.8 = 0.96'));
    }
    var swapButton = ctx.button('החלף סדר', function (b) {
      swapped = !swapped; shown = true; ctx.sfx('click');
      b.setAttribute('aria-pressed', swapped ? 'true' : 'false');
      update();
      ctx.note(swapped ? 'מסלול ב׳ מסמן ערך ביניים ' + m('240') + ' ולא ' + m('160') + ', ובכל זאת הסוף ' + m('192') + '.' : 'חזרנו למסלול א׳: ערך הביניים ' + m('160') + '.');
    }, { id: 'swapOrder', ghost: true, target: 'controls' });
    swapButton.setAttribute('aria-pressed', 'false');
    var choices = [
      { t: 'אותו ערך בכל שלב', f: 'לא: ' + m('160') + ' אינו ' + m('240') + '. ערכי הביניים שונים.' },
      { t: 'אותו סוף, ערכי ביניים שונים', c: true, f: 'נכון: במכפלת אחוזים קבועים הסדר אינו משנה את הסוף ' + m('192') + ', אבל ערך הביניים משתנה. אין כאן תוספת שקלים קבועה ואין עיגול ביניים.' },
      { t: 'המסלול השני מסתיים ב־' + m('200'), f: 'גם במסלול השני המכפיל הכולל הוא ' + m('0.96') + ', לכן ' + m('200 × 0.96 = 192') + '.' },
      { t: 'הסוף תמיד משתנה כשמחליפים סדר', f: 'כאן לא: כפל חילופי, ' + m('0.8 × 1.2 = 1.2 × 0.8') + '. הסדר לא משנה את הסוף של מכפלת אחוזים קבועים.' }
    ];
    choices.forEach(function (choice, index) {
      ctx.button(choice.t, function () {
        if (!shown) { ctx.sfx('error'); ctx.note('קודם לחצו על "החלף סדר" והשוו בין שני המסלולים.'); return; }
        if (choice.c) { ctx.note(choice.f, 'good'); if (!completed) { completed = true; award(ctx); } }
        else { ctx.sfx('error'); ctx.note(choice.f); }
      }, { id: 'swapChoice' + index, ghost: true });
    });
    update();
    ctx.note('לחצו "החלף סדר" והשוו את ערכי הביניים. אחר כך בחרו מה נשאר זהה.');
  }

  function quiz(tA, sub, tip, win, wrongSay, opts, hints) {
    return { mode: 'quiz', tA: tA, sub: sub, tip: tip, btn: 'המשך ←', win: win, wrongSay: wrongSay, opts: opts, hints: hints };
  }
  var steps = [
    {
      mode: 'intro', tA: 'שינויים עוקבים', sub: 'שני שינויים באחוזים ברצף: איך עוקבים אחרי הבסיס?',
      tip: 'שלום, אני אליהו. בחנות הבטיחו עלייה של 10% ואחריה עוד עלייה של 10%. האם זה בדיוק 20%? נעקוב אחרי הבסיס בכל שלב.',
      emoji: '🏷️', eq: m('1.1 × 1.1 = 1.21'),
      note: 'התחלה ' + m('100') + ', אחרי שינוי ראשון ' + m('110') + ', בסוף ' + m('121') + '. מכפילים את המכפילים, לא מחברים את האחוזים. ירידה של ' + m('20%') + ' היא מכפיל ' + m('0.8') + ', לא שקלים.',
      cue: 'מוכנים לעקוב אחרי הבסיס?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'אותו אחוז, בסיס חדש', sub: 'מחיר ' + m('200') + ' ₪: ירידה של ' + m('20%') + ' ואז עלייה של ' + m('20%') + '.' + HOW,
      tip: 'שנו את שני האחוזים ועקבו אחרי הבסיס של כל שלב בטבלה.',
      aspect: [402, 330], alt: 'שלושה פסי מחיר: מחיר התחלתי, אחרי שינוי ראשון ואחרי שינוי שני; שתי ידיות וסרגל עם קו מאה אחוז',
      cue: 'הגדירו את שני השינויים ובחרו הסבר', cueDone: 'הבנתם מה הבסיס השני. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'controls', text: 'הגדירו ירידה של 20 אחוז בשינוי הראשון ועלייה של 20 אחוז בשני.' }, setup: baseScene
    },
    quiz('שתי עליות', 'מחיר של ' + m('500') + ' ₪ עלה ב־' + m('10%') + ' ושוב ב־' + m('10%') + '. מה המחיר הסופי ומה אחוז העלייה הכולל?',
      'כל עלייה היא כפל ב־1.1 של הערך העדכני.', 'נכון. שני מכפילים נותנים ' + m('1.21') + '.', 'אל תחברו את האחוזים. מצאו קודם את הערך אחרי העלייה הראשונה.',
      [
        { t: m('600') + ' ₪, ' + m('20%'), f: 'חיברת את האחוזים או חישבת גם את התוספת השנייה מתוך ' + m('500') + '. היא ' + m('55') + ' מתוך ' + m('550') + '.' },
        { t: m('550') + ' ₪, ' + m('10%'), f: 'זהו ערך הביניים; חסרה העלייה השנייה.' },
        { t: m('605') + ' ₪, ' + m('21%'), c: true, f: 'נכון: ' + m('500 × 1.1 = 550') + ', ואז ' + m('550 × 1.1 = 605') + '. המכפיל הכולל ' + m('1.21') + '.' },
        { t: m('105') + ' ₪, ' + m('21%'), f: m('105') + ' הוא סכום התוספת הכוללת. המחיר כולל גם את ' + m('500') + ' השקלים שבהתחלה.' }
      ],
      ['מצאו את הערך אחרי השלב הראשון.', 'כל עלייה היא כפל ב־' + m('1.1') + '.', 'השוו את ' + m('605') + ' ל־' + m('500') + '.']),
    {
      mode: 'scene', tA: 'מחליפים סדר, לא מחברים', sub: 'שני שינויים של ' + m('−20%') + ' ו־' + m('+20%') + ' בשני סדרים. לחצו על הכפתור "החלף סדר" או הפעילו אותו ב־Enter או Space.',
      tip: 'שני מסלולים, שתי טבלאות. השוו ערכי ביניים וגם את הסוף.',
      aspect: [402, 290], alt: 'שני מסלולים של שלושה פסים: מאתיים, מאה ושישים, מאה תשעים ושניים; ומאתיים, מאתיים וארבעים, מאה תשעים ושניים',
      cue: 'החליפו סדר ובחרו מה נשאר זהה', cueDone: 'הסוף זהה, הביניים שונים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'controls', text: 'לחצו "החלף סדר" כדי להשוות את שני המסלולים.' }, setup: swapScene
    },
    quiz('ירידה ועלייה שוות', 'מחיר ' + m('200') + ' ₪ ירד ב־' + m('20%') + ' ואז עלה ב־' + m('20%') + '. מה המחיר הסופי ומה השינוי הכולל?',
      'האחוזים שווים אבל הבסיסים שונים.', 'נכון. המכפיל הכולל ' + m('0.96') + ' קטן מ־1, ולכן זו ירידה של ' + m('4%') + '.', 'סמנו את שני המכפילים וכפלו אותם.',
      [
        { t: m('200') + ' ₪, אין שינוי', f: 'האחוזים שווים אך הבסיסים שונים. העלייה היא ' + m('32') + ', לא ' + m('40') + '.' },
        { t: m('192') + ' ₪, ירידה של ' + m('96%'), f: m('96%') + ' הוא החלק שנשאר; החלק שירד הוא ההשלמה ל־' + m('100%') + '.' },
        { t: m('208') + ' ₪, עלייה של ' + m('4%'), f: 'המכפיל ' + m('0.96') + ' קטן מ־' + m('1') + '. לכן השינוי כלפי מטה.' },
        { t: m('192') + ' ₪, ירידה של ' + m('4%'), c: true, f: 'נכון: ' + m('200 × 0.8 × 1.2 = 192') + ', המכפיל ' + m('0.96') + '.' }
      ],
      ['סמנו את שני המכפילים.', 'כפלו אותם זה בזה.', 'השוו את המכפלה ל־' + m('1') + '.']),
    {
      mode: 'scene', tA: 'מוצאים שינוי חסר', sub: 'מ־' + m('100') + ' עולים ב־' + m('25%') + ' וחוזרים ל־' + m('100') + '. מצאו את הירידה.' + HOW,
      tip: 'הצגת המכפילים והצגת החלוקה הן שתי דרכים לאותו הסבר.',
      aspect: [402, 330], alt: 'שלושה פסי מחיר: מאה, מאה עשרים וחמש ואחרי שינוי שני; שתי ידיות וסרגל עם קו מאה אחוז',
      cue: 'כוונו ל־25 אחוז ול־מינוס 20 אחוז ובחרו חישוב', cueDone: 'מצאתם את מכפיל הירידה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'controls', text: 'הגדירו עלייה של 25 אחוז וחפשו ירידה שמחזירה ל־100.' }, setup: returnScene
    },
    quiz('המחיר שבהתחלה', 'מחיר ירד ב־' + m('20%') + ' ואחר כך עלה ב־' + m('20%') + '. בסוף הוא ' + m('192') + ' ₪. מה היה המחיר בתחילה?',
      'מחפשים התחלה: הופכים את הכפל לחילוק במכפיל הכולל.', 'נכון. ' + m('192 ÷ 0.96 = 200') + '.', 'מצאו קודם את המכפיל הכולל ואז חלקו בו.',
      [
        { t: m('192') + ' ₪', f: 'הנחת ששינויים שווים מבטלים זה את זה, אך המכפיל הכולל הוא ' + m('0.96') + '.' },
        { t: m('184.32') + ' ₪', f: 'כפלת ב־' + m('0.96') + ' שוב. כשמחפשים התחלה הופכים את פעולת הכפל לחילוק.' },
        { t: m('200') + ' ₪', c: true, f: 'נכון: ' + m('0.8 × 1.2 = 0.96') + ' ו־' + m('192 ÷ 0.96 = 200') + '. בדיקה: ' + m('200 → 160 → 192') + '.' },
        { t: m('240') + ' ₪', f: 'חילקת רק ב־' + m('0.8') + ' והתעלמת מהשלב השני. יש להפוך את הרצף כולו.' }
      ],
      ['מצאו קודם מכפיל כולל.', 'ההתחלה כפול ' + m('0.96') + ' היא ' + m('192') + '.', 'חלקו את ' + m('192') + ' במכפיל הכולל.']),
    quiz('איזה אחוז חסר?', m('200') + ' ₪ עלו ב־' + m('20%') + ' והשתנו שוב. המחיר הסופי ' + m('216') + ' ₪. מהו השינוי השני?',
      'השינוי השני נמדד ביחס לערך הביניים, לא ביחס להתחלה.', 'נכון. ' + m('216 ÷ 240 = 0.9') + ', ירידה של ' + m('10%') + '.', 'חשבו ערך ביניים ואז מצאו את היחס בין הסוף לערך הביניים.',
      [
        { t: 'עלייה של ' + m('8%'), f: 'זהו השינוי הכולל ביחס ל־' + m('200') + ', לא השינוי השני ביחס ל־' + m('240') + '.' },
        { t: 'ירידה של ' + m('12%'), f: 'הפחתת ' + m('8%') + ' מ־' + m('20%') + ' כאילו אחוזי רצף מתחברים. בדקו את בסיס ' + m('240') + '.' },
        { t: 'ירידה של ' + m('10%'), c: true, f: 'נכון: אחרי הראשון ' + m('240') + '; ' + m('216 ÷ 240 = 0.9') + ', ולכן ירידה של ' + m('10%') + '.' },
        { t: 'ירידה של ' + m('24%'), f: m('24') + ' הוא הפרש בשקלים. כדי להפכו לאחוז מחלקים ב־' + m('240') + '.' }
      ],
      ['חשבו ערך ביניים.', 'מצאו את היחס בין הסוף לערך הביניים.', 'המירו מכפיל לאחוז.']),
    {
      mode: 'finish', tA: 'סיימתם את השינויים העוקבים', sub: 'הבסיס מתעדכן בכל שלב; את ההתחלה מוצאים בחלוקה במכפיל הכולל.',
      tip: 'כל הכבוד. אפשר לנסות את הבונוס או לשחק שוב.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'הבסיס מתעדכן בכל שלב; את ההתחלה מוצאים בחלוקה במכפיל הכולל.',
      formula: 'מכפיל כולל: ' + m('× 1.1 × 0.8')
    }
  ];
  var BANK = [
    { start: 200, p: [10, 10, -20] }, { start: 300, p: [20, 20, -30] },
    { start: 400, p: [-10, -10, 20] }, { start: 500, p: [50, -20, -20] }
  ];
  window.NoamGame.boot({
    slug: 'successive-percent-changes-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'מכפיל כולל', math: '1.1 × 1.1 = 1.21' },
      { step: 4, name: 'שינוי כולל', math: '0.8 × 1.2 = 0.96' },
      { step: 6, name: 'ערך התחלתי', math: '192 ÷ 0.96 = 200' },
      { step: 7, name: 'שינוי חסר', math: '216 ÷ 240 = 0.9' }
    ],
    bonus: {
      label: 'בונוס: שלושה שינויים', closeLabel: 'סגור את הבונוס', hint: 'בחרו תשובה בכפתורים. אפשר גם במקלדת.',
      setup: function (box, ctx) {
        var index = 0, q = null;
        box.innerHTML = '<div class="bTitle">שלושה שינויים ברצף</div><div class="bSub" data-sub></div>'
          + '<div class="bChip" data-chip dir="ltr"></div><div data-opts style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"></div>'
          + '<div class="bOk" data-note role="status" aria-live="polite" hidden></div>'
          + '<button type="button" class="bDice" data-next style="min-height:44px;min-width:44px">תרגיל חדש ↻</button>';
        function build() {
          var item = BANK[index % BANK.length], vals = [item.start], mult = 1, additive = 0, i;
          for (i = 0; i < 3; i++) { vals.push(roundTo(vals[i] * (1 + item.p[i] / 100), 3)); mult *= 1 + item.p[i] / 100; additive += item.p[i]; }
          var answer = roundTo(vals[3], 2);
          var wrong = [
            { v: roundTo(item.start * (1 + additive / 100), 2), f: 'חיברת את האחוזים: ' + m(item.p.map(signed).join(' ') + ' = ' + signed(additive)) + '. כל שלב מכפיל את הערך העדכני, לכן הטבלה: ' + m(vals.map(function (v) { return num(v, 2); }).join(' → ')) + '.' },
            { v: roundTo(vals[2], 2), f: 'השמטת את השלב האחרון (' + m(signed(item.p[2]) + '%') + '). הטבלה: ' + m(vals.map(function (v) { return num(v, 2); }).join(' → ')) + '.' },
            { v: roundTo(item.start * (1 + item.p[2] / 100), 2), f: 'התחשבת רק בשינוי האחרון. השמטת את שני השלבים הראשונים. הטבלה: ' + m(vals.map(function (v) { return num(v, 2); }).join(' → ')) + '.' }
          ];
          var options = [{ v: answer, c: true, f: 'נכון! ' + m(vals.map(function (v) { return num(v, 2); }).join(' → ')) + ', מכפיל כולל ' + m(num(mult, 4)) + '.' }].concat(wrong);
          q = { item: item, options: options.slice(index % 4).concat(options.slice(0, index % 4)) };
          box.querySelector('[data-sub]').innerHTML = 'מחיר ' + bdi(String(item.start)) + ' ₪ השתנה ב־' + item.p.map(function (p) { return bdi(signed(p) + '%'); }).join(', ואז ב־') + '. מה המחיר בסוף?';
          box.querySelector('[data-chip]').textContent = item.p.map(function (p) { return num(1 + p / 100, 2); }).join(' × ');
          var holder = box.querySelector('[data-opts]');
          holder.innerHTML = '';
          q.options.forEach(function (option) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'bDice'; b.style.minHeight = '44px'; b.style.minWidth = '44px';
            b.innerHTML = bdi(num(option.v, 2)) + ' ₪';
            b.addEventListener('click', function () {
              var note = box.querySelector('[data-note]');
              note.hidden = false; note.style.color = option.c ? PAL.good : BAD;
              note.innerHTML = option.f; ctx.sfx(option.c ? 'correct' : 'error');
            });
            holder.appendChild(b);
          });
          box.querySelector('[data-note]').hidden = true;
        }
        box.querySelector('[data-next]').addEventListener('click', function () { ctx.sfx('click'); index += 1; build(); });
        build();
      }
    }
  });
}());
