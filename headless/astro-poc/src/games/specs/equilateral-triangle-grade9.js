/** נושא 22, כיתה ט׳: שלוש צלעות שוות, קטע מיוחד, גובה ושטח. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 380;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft;
  var GOOD = '#166534', FOCUS = '#b45309';
  var A = { x: 201, y: 265 - 121 * Math.sqrt(3) };
  var B = { x: 80, y: 265 }, C = { x: 322, y: 265 };
  var NAMES = ['A', 'B', 'C'], VERTICES = [A, B, C];

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function label(x, y, value, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="ltr" text-anchor="middle" font-family="Secular One, sans-serif" font-size="'
      + (size || 17) + '" fill="' + (colour || INK) + '">' + value + '</text>';
  }
  function style() {
    return '<style>.eq-handle:focus{outline:none}.eq-handle:focus .eq-dot{stroke:' + FOCUS
      + ';stroke-width:6}#sceneExtra button:focus-visible,#sceneRow button:focus-visible{outline:3px solid '
      + FOCUS + ';outline-offset:3px}</style>';
  }
  function handle(id, name, low, high, value) {
    return '<g id="' + id + '" class="eq-handle" tabindex="0" role="slider" aria-label="' + name
      + '" aria-valuemin="' + low + '" aria-valuemax="' + high + '" aria-valuenow="' + value
      + '" aria-valuetext="מוכן לחקירה" style="cursor:grab"><circle r="40" fill="transparent"/>'
      + '<circle class="eq-dot" r="12" fill="' + MAIN + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function tick(id) { return '<line id="' + id + '" stroke="' + MAIN + '" stroke-width="3"/>'; }
  function putTick(ctx, id, p, q) {
    var dx = q.x - p.x, dy = q.y - p.y, length = Math.sqrt(dx * dx + dy * dy);
    var nx = -dy * 8 / length, ny = dx * 8 / length;
    var node = ctx.el(id), x = (p.x + q.x) / 2, y = (p.y + q.y) / 2;
    node.setAttribute('x1', x - nx); node.setAttribute('y1', y - ny);
    node.setAttribute('x2', x + nx); node.setAttribute('y2', y + ny);
  }
  function baseTriangle() {
    return '<polygon points="' + A.x + ',' + A.y + ' ' + B.x + ',' + B.y + ' ' + C.x + ',' + C.y
      + '" fill="' + SOFT + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + tick('eq-tick-ab') + tick('eq-tick-ac') + tick('eq-tick-bc')
      + label(201, 25, 'A') + label(64, 291, 'B') + label(338, 291, 'C');
  }
  function markBase(ctx) {
    putTick(ctx, 'eq-tick-ab', A, B); putTick(ctx, 'eq-tick-ac', A, C); putTick(ctx, 'eq-tick-bc', B, C);
    // Interactive children must not be flattened by the engine's default image role.
    ctx.svg.setAttribute('role', 'group');
  }
  function sceneButton(ctx, id, text, action) {
    var buttonNode = ctx.button(text, action, { id: id });
    buttonNode.style.minWidth = '44px'; buttonNode.style.minHeight = '48px';
    buttonNode.setAttribute('aria-label', text);
    return buttonNode;
  }
  function wireSlider(ctx, node, cfg) {
    node.addEventListener('keydown', function (event) {
      var delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (delta) { event.preventDefault(); cfg.set(cfg.get() + delta * cfg.step); }
      else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); cfg.set(event.key === 'Home' ? cfg.low : cfg.high);
      } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); cfg.commit(); }
    });
    ctx.drag(node, { move: function (x, y) { cfg.set(cfg.project(x, y)); }, end: cfg.commit });
  }
  function fractionSvg(x, y, numerator, denominator) {
    return label(x, y, numerator, 17) + '<line x1="' + (x - 28) + '" y1="' + (y + 7)
      + '" x2="' + (x + 28) + '" y2="' + (y + 7) + '" stroke="' + INK + '" stroke-width="2"/>'
      + label(x, y + 28, denominator, 17);
  }

  function anglesScene(ctx) {
    var selected = 0, seen = [false, false, false], completed = false;
    ctx.draw(style() + baseTriangle()
      + '<path d="M181 ' + (A.y + 34.64) + ' A40 40 0 0 0 221 ' + (A.y + 34.64) + '" fill="none" stroke="' + MAIN + '" stroke-width="3"/>'
      + '<path d="M120 265 A40 40 0 0 0 100 230.36" fill="none" stroke="' + MAIN + '" stroke-width="3"/>'
      + '<path d="M302 230.36 A40 40 0 0 0 282 265" fill="none" stroke="' + MAIN + '" stroke-width="3"/>'
      + label(201, 126, '?', 20, GOOD, 'eq-angle-label-0')
      + label(132, 247, '?', 20, GOOD, 'eq-angle-label-1')
      + label(270, 247, '?', 20, GOOD, 'eq-angle-label-2')
      + label(201, 329, 'AB = BC = CA', 20)
      + handle('eq-angle-probe', 'גשש זוויות: בחר קודקוד בחיצים או בגרירה, וחקור עם Enter או רווח', 0, 2, 0));
    markBase(ctx);
    var probe = ctx.el('eq-angle-probe');
    var controls = ctx.extra('<div class="sceneStrip"><b>בכל שלוש הצלעות אותו סימון שוויון</b>'
      + '<div data-eq-visited role="status" aria-live="polite">נחקרו 0 מתוך 3 קודקודים</div></div>');
    function updateProbe() {
      var p = VERTICES[selected];
      probe.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      probe.setAttribute('aria-valuenow', String(selected));
      probe.setAttribute('aria-valuetext', 'קודקוד ' + NAMES[selected] + (seen[selected] ? ', נחקר: 60 מעלות' : ', טרם נחקר; Enter או רווח לחקירה'));
    }
    function select(value) { selected = clamp(Math.round(value), 0, 2); updateProbe(); }
    function inspect() {
      seen[selected] = true;
      ctx.el('eq-angle-label-' + selected).textContent = '60°';
      var count = seen.filter(function (value) { return value; }).length;
      controls.querySelector('[data-eq-visited]').textContent = 'נחקרו ' + count + ' מתוך 3 קודקודים';
      NAMES.forEach(function (name, index) {
        ctx.el('eq-angle-' + name).setAttribute('aria-pressed', String(seen[index]));
      });
      updateProbe();
      ctx.caption(m('AB = BC = CA ⇒ ∠A = ∠B = ∠C = 60°'));
      ctx.note('לא מודדים לפי המראה: מול צלעות שוות זוויות שוות. שלוש הזוויות שוות וסכומן '
        + m('180°') + ', לכן כל אחת היא ' + m('60°') + '.', 'good');
      if (count === 3 && !completed) {
        completed = true; ctx.solved(); ctx.sfx('correct'); ctx.burst(12);
      }
    }
    NAMES.forEach(function (name, index) {
      var buttonNode = sceneButton(ctx, 'eq-angle-' + name, 'חקור את הזווית ב־' + name, function () { select(index); inspect(); });
      buttonNode.setAttribute('aria-pressed', 'false');
      ctx.register('angle-' + name, buttonNode);
    });
    wireSlider(ctx, probe, {
      get: function () { return selected; }, set: select, commit: inspect, step: 1, low: 0, high: 2,
      project: function (x, y) {
        var nearest = 0, distance = Infinity;
        VERTICES.forEach(function (p, index) {
          var d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
          if (d < distance) { nearest = index; distance = d; }
        });
        return nearest;
      }
    });
    updateProbe();
    ctx.caption(m('AB = BC = CA'));
    ctx.note('חקור את A, B ו־C: גרור את הגשש לקודקוד ושחרר, לחץ על הכפתורים, או בחר בחיצים ואשר עם Enter או רווח. שלושת הסימונים הם נתון, לא ניחוש מהציור.');
  }

  function specialSegmentScene(ctx) {
    var foot = 3, completed = false;
    ctx.draw(style() + baseTriangle()
      + '<line id="eq-ad" x1="' + A.x + '" y1="' + A.y + '" x2="0" y2="265" stroke="' + MAIN + '" stroke-width="4"/>'
      + '<path id="eq-right-angle" d="M201 247 H219 V265" fill="none" stroke="' + GOOD + '" stroke-width="3" display="none"/>'
      + '<g id="eq-half-marks" display="none"><line x1="140" y1="256" x2="140" y2="274" stroke="' + GOOD + '" stroke-width="3"/>'
      + '<line x1="261" y1="256" x2="261" y2="274" stroke="' + GOOD + '" stroke-width="3"/></g>'
      + label(201, 294, 'D', 17, MAIN, 'eq-d-label')
      + label(145, 321, '', 17, INK, 'eq-bd-label') + label(267, 321, '', 17, INK, 'eq-dc-label')
      + label(201, 355, 'AB = AC = BC = 12', 18)
      + handle('eq-foot-handle', 'נקודה D על BC: גרור או הזז בחיצים, Enter או רווח בודקים את שלוש התכונות', 1, 11, foot));
    markBase(ctx);
    var node = ctx.el('eq-foot-handle');
    var controls = ctx.extra('<div class="sceneStrip"><b>כל האורכים בס״מ; הקטע AD עדיין אינו מסומן כגובה</b>'
      + '<div data-eq-angle-pair dir="ltr" class="math" aria-live="polite"></div>'
      + '<div data-eq-foot-status role="status" aria-live="polite"></div></div>');
    function renderFoot() {
      var x = B.x + (C.x - B.x) * foot / 12, middle = foot === 6;
      var alpha = 30 + Math.atan((foot - 6) / (6 * Math.sqrt(3))) * 180 / Math.PI;
      node.setAttribute('transform', 'translate(' + x + ' 265)');
      node.setAttribute('aria-valuenow', String(foot));
      node.setAttribute('aria-valuetext', 'BD באורך ' + foot + ' סנטימטרים, DC באורך ' + (12 - foot) + ' סנטימטרים' + (middle ? '; D באמצע' : '; D אינה באמצע'));
      ctx.el('eq-ad').setAttribute('x2', x);
      ctx.el('eq-d-label').setAttribute('x', x);
      ctx.el('eq-bd-label').textContent = 'BD = ' + foot;
      ctx.el('eq-dc-label').textContent = 'DC = ' + (12 - foot);
      ctx.el('eq-right-angle').setAttribute('display', middle ? 'inline' : 'none');
      ctx.el('eq-half-marks').setAttribute('display', middle ? 'inline' : 'none');
      controls.querySelector('[data-eq-angle-pair]').textContent = middle ? '∠BAD = ∠DAC = 30°'
        : '∠BAD ≈ ' + alpha.toFixed(1) + '° · ∠DAC ≈ ' + (60 - alpha).toFixed(1) + '°';
      controls.querySelector('[data-eq-foot-status]').textContent = middle ? 'שני החלקים שווים. אשר את הבנייה כדי לקרוא את הנימוק.' : 'הזז את D עד ששני חלקי הבסיס שווים.';
    }
    function setFoot(value) { foot = clamp(Math.round(value), 1, 11); renderFoot(); }
    function verifyFoot() {
      if (foot !== 6) {
        ctx.sfx('error'); ctx.note('כרגע ' + m('BD ≠ DC') + '. AD הוא רק קטע לקצה שבחרת; אי אפשר לקרוא לו תיכון, גובה או חוצה זווית בלי נימוק. נסה את אמצע הבסיס.');
        return;
      }
      ctx.caption(m('BD = DC = 6 · AD ⟂ BC · ∠BAD = ∠DAC = 30°'));
      ctx.note('הנימוק: ' + m('AB = AC') + ', ' + m('BD = DC') + ' ו־AD צלע משותפת. לכן '
        + m('△ABD ≅ △ACD') + ' לפי צלע־צלע־צלע. זוויות D שוות וצמודות, ולכן כל אחת '
        + m('90°') + '; זווית A היא ' + m('60°') + ' ונחצית לשתי זוויות של ' + m('30°') + '. AD הוא תיכון, גובה וחוצה זווית.', 'good');
      controls.querySelector('[data-eq-foot-status]').textContent = 'הבנייה והנימוק הושלמו: תיכון, גובה וחוצה זווית באותו קטע.';
      if (!completed) { completed = true; ctx.solved(); ctx.sfx('correct'); ctx.burst(12); }
    }
    sceneButton(ctx, 'eq-foot-left', 'הזז את D צעד לכיוון B', function () { setFoot(foot - 1); });
    sceneButton(ctx, 'eq-foot-right', 'הזז את D צעד לכיוון C', function () { setFoot(foot + 1); });
    var checkNode = sceneButton(ctx, 'eq-foot-check', 'אשר: תיכון, גובה וחוצה זווית', verifyFoot);
    ctx.register('foot-check', checkNode);
    wireSlider(ctx, node, { get: function () { return foot; }, set: setFoot, commit: verifyFoot,
      step: 1, low: 1, high: 11, project: function (x) { return (x - B.x) * 12 / (C.x - B.x); } });
    renderFoot();
    ctx.caption(m('AB = AC = BC = 12'));
    ctx.note('גרור את D ושחרר לבדיקה, השתמש בכפתורי ההזזה והאישור, או הזז בחיצים ואשר עם Enter או רווח. חפש מיקום שבו AD ממלא את שלושת התפקידים.');
  }

  function heightAreaScene(ctx) {
    var side = 4, completed = false;
    ctx.draw(style()
      + '<polygon id="eq-half-left" points="" fill="' + SOFT + '"/>'
      + '<polygon id="eq-half-right" points="" fill="#fef3c7"/>'
      + '<polygon id="eq-size-triangle" points="" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<line id="eq-height" x1="201" y1="0" x2="201" y2="280" stroke="' + MAIN + '" stroke-width="3" stroke-dasharray="7 4"/>'
      + '<path d="M201 264 H217 V280" fill="none" stroke="' + GOOD + '" stroke-width="2.5"/>'
      + tick('eq-size-ab') + tick('eq-size-ac') + tick('eq-size-bc')
      + label(201, 24, 'A', 17, INK, 'eq-size-a')
      + label(0, 306, 'B', 17, INK, 'eq-size-b') + label(0, 306, 'C', 17, INK, 'eq-size-c')
      + label(201, 306, 'D', 17, MAIN)
      + label(201, 322, '', 18, INK, 'eq-size-side')
      + label(245, 190, '', 18, MAIN, 'eq-size-height')
      + label(105, 350, 'h =', 18) + fractionSvg(158, 340, 'a√3', '2')
      + label(247, 350, 'S =', 18) + fractionSvg(305, 340, 'a²√3', '4')
      + handle('eq-side-handle', 'אורך צלע a: גרור את C או הזז בחיצים בשתי יחידות; Enter או רווח בודקים את השטח', 4, 12, side));
    ctx.svg.setAttribute('role', 'group');
    var node = ctx.el('eq-side-handle');
    var controls = ctx.extra('<div class="sceneStrip"><b>יעד: שטח 36√3 סמ״ר; בכל שינוי שלוש הצלעות נשארות שוות</b>'
      + '<div data-eq-side-values class="math" dir="ltr" aria-live="polite"></div>'
      + '<div data-eq-area-status role="status" aria-live="polite"></div></div>');
    function renderSize() {
      var p = { x: 201, y: 280 - side * 10 * Math.sqrt(3) };
      var q = { x: 201 - side * 10, y: 280 }, r = { x: 201 + side * 10, y: 280 };
      var d = { x: 201, y: 280 };
      ctx.el('eq-size-triangle').setAttribute('points', p.x + ',' + p.y + ' ' + q.x + ',280 ' + r.x + ',280');
      ctx.el('eq-half-left').setAttribute('points', p.x + ',' + p.y + ' ' + q.x + ',280 201,280');
      ctx.el('eq-half-right').setAttribute('points', p.x + ',' + p.y + ' 201,280 ' + r.x + ',280');
      ctx.el('eq-height').setAttribute('y1', p.y);
      ctx.el('eq-size-a').setAttribute('y', p.y - 18);
      ctx.el('eq-size-b').setAttribute('x', q.x - 12); ctx.el('eq-size-c').setAttribute('x', r.x + 12);
      ctx.el('eq-size-side').textContent = 'a = ' + side;
      ctx.el('eq-size-height').textContent = 'h = ' + (side / 2) + '√3';
      ctx.el('eq-size-height').setAttribute('y', (p.y + d.y) / 2);
      putTick(ctx, 'eq-size-ab', p, q); putTick(ctx, 'eq-size-ac', p, r); putTick(ctx, 'eq-size-bc', q, r);
      node.setAttribute('transform', 'translate(' + r.x + ' 280)');
      node.setAttribute('aria-valuenow', String(side));
      node.setAttribute('aria-valuetext', 'צלע ' + side + ' סנטימטרים; גובה ' + (side / 2) + ' כפול שורש שלוש; שטח ' + (side * side / 4) + ' כפול שורש שלוש סנטימטרים רבועים');
      controls.querySelector('[data-eq-side-values]').textContent = 'BD = DC = ' + (side / 2) + ' · h² = ' + (side * side * 3 / 4) + ' · S = ' + (side * side / 4) + '√3';
      controls.querySelector('[data-eq-area-status]').textContent = side === 12 ? 'השטח מתאים ליעד. אשר את החישוב.' : 'השטח עדיין קטן מהיעד. הגדל את הצלע.';
      ctx.caption('גובה בריבוע ועוד חצי צלע בריבוע שווים לצלע בריבוע; שטח הוא מחצית מכפלת הבסיס בגובה.');
    }
    function setSide(value) { side = clamp(Math.round(value / 2) * 2, 4, 12); renderSize(); }
    function verifyArea() {
      if (side !== 12) {
        ctx.sfx('error'); ctx.note('השטח כרגע ' + m((side * side / 4) + '√3') + ' סמ״ר. הגדל את הצלע, ועקוב גם אחרי הגובה. היעד הוא ' + m('36√3') + ' סמ״ר.');
        return;
      }
      ctx.caption(m('h² = 12² − 6² = 108 · h = 6√3 · S = 36√3'));
      ctx.note('הצלע היא ' + m('12') + ' ס״מ, וחצי הבסיס ' + m('6') + ' ס״מ. פיתגורס במשולש ישר־הזווית '
        + m('ABD') + ' נותן ' + m('h² = 144 − 36 = 108') + ', ולכן הגובה החיובי הוא '
        + m('6√3') + ' ס״מ. מחצית מכפלת ' + m('12') + ' ב־' + m('6√3') + ' היא ' + m('36√3') + ' סמ״ר.', 'good');
      controls.querySelector('[data-eq-area-status]').textContent = 'היעד הושג באמצעות חצי בסיס, פיתגורס ושטח משולש.';
      if (!completed) { completed = true; ctx.solved(); ctx.sfx('correct'); ctx.burst(12); }
    }
    sceneButton(ctx, 'eq-side-less', 'הקטן את שלוש הצלעות ב־2 ס״מ', function () { setSide(side - 2); });
    sceneButton(ctx, 'eq-side-more', 'הגדל את שלוש הצלעות ב־2 ס״מ', function () { setSide(side + 2); });
    var checkNode = sceneButton(ctx, 'eq-area-check', 'בדוק את השטח והגובה', verifyArea);
    ctx.register('area-check', checkNode);
    wireSlider(ctx, node, { get: function () { return side; }, set: setSide, commit: verifyArea,
      step: 2, low: 4, high: 12, project: function (x) { return (x - 201) / 10; } });
    renderSize();
    ctx.note('הגדל את המשולש השווה־צלעות עד לשטח היעד. גרור את C ושחרר לבדיקה, השתמש בכפתורי הגודל והבדיקה, או בחיצים וב־Enter או רווח. D נשאר אמצע הבסיס, ולכן AD גובה.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'משולש שווה־צלעות עם אליהו',
      sub: 'העמקה לכיתה ט׳: שלוש זוויות קבועות, קטע בעל שלושה תפקידים, גובה ושטח.',
      tip: 'שלום, אני אליהו. כאן כל שלוש הצלעות שוות. נבנה גובה ונחשב שטח בלי להסתמך על המראה.',
      emoji: '△', eq: m('AB = BC = CA'),
      note: 'משולש שווה־צלעות אינו רק שתי שוקיים שוות. כל הזוויות שלו שוות ל־60 מעלות, ומהן נגיע לבנייה ולחישוב.',
      cue: 'מתחילים משלוש צלעות שוות', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שלוש צלעות — שלוש זוויות',
      sub: 'חקור את שלושת הקודקודים בגרירה, בכפתורים או בחיצים; Enter או רווח מאשרים חקירה.',
      tip: 'סימוני השוויון על כל שלוש הצלעות הם הנתון. בכל קודקוד נבדוק מדוע הזווית היא 60 מעלות.',
      cue: 'חקור את A, B ו־C', cueDone: 'כל שלוש הזוויות 60°. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שווה־צלעות ABC עם שלושה סימוני שוויון וגשש נגיש בין שלושת הקודקודים; חקירה חושפת בכל קודקוד זווית של 60 מעלות.',
      nudge: { target: 'angle-A', text: 'גרור לקודקוד ושחרר, לחץ על כפתור חקירה, או בחר בחיצים ואשר עם Enter או רווח.' },
      setup: anglesScene
    },
    {
      mode: 'quiz', tA: 'הזווית קובעת את הנעלם',
      sub: 'במשולש שווה־צלעות ABC נתון ' + m('∠B = (2x + 10)°') + '. מה ערך ' + m('x') + '?',
      tip: 'כל הזוויות במשולש שווה־צלעות הן 60 מעלות. השווה את הביטוי ל־60, לא ל־180.',
      btn: 'המשך ←', win: 'נכון. שלוש צלעות שוות נותנות שלוש זוויות שוות; כל זווית היא 60 מעלות.',
      wrongSay: 'סכום הזוויות הוא 180 מעלות, אבל הביטוי מתאר זווית אחת בלבד.',
      opts: [
        { t: m('25'), c: true, f: m('2x + 10 = 60 ⇒ 2x = 50 ⇒ x = 25') + '. בדיקה: ' + m('2 · 25 + 10 = 60') + '.' },
        { t: m('30'), f: 'התעלמת מהתוספת 10. בהצבה מתקבל ' + m('2 · 30 + 10 = 70') + ', לא 60 מעלות.' },
        { t: m('85'), f: 'זו התוצאה של השוואת זווית אחת ל־180. בהצבה מתקבל ' + m('2 · 85 + 10 = 180') + ', אך כל זווית כאן היא 60 מעלות.' },
        { t: m('20'), f: 'ההצבה נותנת ' + m('2 · 20 + 10 = 50') + ' מעלות. צריך לחסר 10 מ־60 ואז לחלק בשתיים.' }
      ],
      hints: ['מול שלוש צלעות שוות נמצאות שלוש זוויות שוות שסכומן 180 מעלות.', 'כל זווית היא 60 מעלות, לכן פתרו את ' + m('2x + 10 = 60') + '.']
    },
    {
      mode: 'scene', tA: 'קטע אחד — שלושה תפקידים',
      sub: 'מקם את D על BC בגרירה, בכפתורים או בחיצים. אשר בכפתור, Enter או רווח.',
      tip: 'כל צלע במשולש היא 12 ס״מ. חפש את אמצע BC, ואז נראה כיצד חפיפה מוכיחה גם אנכיות וגם חציית זווית.',
      cue: 'מקם את D באמצע ואשר את הבנייה', cueDone: 'AD תיכון, גובה וחוצה זווית. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שווה־צלעות ABC שצלעו 12 סנטימטרים, ונקודה D נעה על BC. מוצגים חלקי הבסיס וזוויות A; באמצע נחשפים שני חצאים שווים וזווית ישרה.',
      nudge: { target: 'foot-check', text: 'מצא שני חלקים של 6 ס״מ בעזרת גרירה, כפתורים או חיצים, ואשר את הבנייה.' },
      setup: specialSegmentScene
    },
    {
      mode: 'quiz', tA: 'גובה במשולש שווה־צלעות',
      sub: 'ABC שווה־צלעות, ' + m('BC = 14') + ' ס״מ. D על BC ו־' + m('AD ⟂ BC') + '. מה נכון?',
      tip: 'במשולש שווה־צלעות הגובה מקודקוד הוא גם תיכון וחוצה זווית. חשב חצי בסיס וחצי מזווית של 60 מעלות.',
      btn: 'המשך ←', win: 'נכון. מחצית הבסיס היא 7 ס״מ, ומחצית זווית A היא 30 מעלות.',
      wrongSay: 'שני חצאים שונים: חצי מאורך 14 וחצי מזווית 60. התנאי שווה־צלעות חיוני כאן.',
      opts: [
        { t: m('BD = 7') + ' ס״מ, ' + m('∠BAD = 30°'), c: true, f: 'AD גובה במשולש שווה־צלעות, ולכן גם תיכון וחוצה זווית: ' + m('BD = DC = 7') + ' ס״מ ו־' + m('∠BAD = ∠DAC = 30°') + '.' },
        { t: m('BD = 14') + ' ס״מ, ' + m('∠BAD = 30°'), f: 'זווית החלק נכונה, אך 14 הוא כל הבסיס. D אמצע BC, לכן BD הוא 7 ס״מ.' },
        { t: m('BD = 7') + ' ס״מ, ' + m('∠BAD = 60°'), f: 'אורך החצי נכון, אבל 60 מעלות היא כל זווית A. AD חוצה אותה לשני חלקים של 30 מעלות.' },
        { t: m('BD = 7') + ' ס״מ, ' + m('∠BAD = 45°'), f: '45 הוא חצי מזווית ישרה, אבל זווית A היא 60 מעלות. הזווית הישרה נמצאת ב־D, לא ב־A.' }
      ],
      hints: ['הגובה מקודקוד במשולש שווה־צלעות מגיע לאמצע הצלע שמולו וגם חוצה את זווית הקודקוד.', 'חצי מ־14 הוא 7; כל זווית במשולש שווה־צלעות היא 60 מעלות, והקטע AD חוצה את זווית A.']
    },
    {
      mode: 'scene', tA: 'מהצלע לגובה ולשטח',
      sub: 'בנה שטח של ' + m('36√3') + ' סמ״ר. גרירה, כפתורי גודל או חיצים; בדיקה בכפתור, Enter או רווח.',
      tip: 'הגובה מחלק את הבסיס לשניים. במשולש ישר־הזווית שנוצר, הצלע המקורית היא היתר וחצי הבסיס הוא ניצב.',
      cue: 'התאם את הצלע לשטח היעד ואשר', cueDone: 'הגובה והשטח חושבו. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, H], alt: 'משולש שווה־צלעות נבנה בגודל משתנה, ושני חצאיו ישרי־זווית בצבעים שונים. D אמצע הבסיס, AD גובה, והנוסחאות לגובה ולשטח מוצגות בשברים עם קו אופקי.',
      nudge: { target: 'area-check', text: 'שנה את אורך הצלע בגרירה, בכפתורים או בחיצים, עקוב אחרי השטח ואשר כאשר הוא 36 כפול שורש שלוש.' },
      setup: heightAreaScene
    },
    {
      mode: 'quiz', tA: 'מחשבים גובה מדויק',
      sub: 'במשולש שווה־צלעות אורך כל צלע הוא ' + m('10') + ' ס״מ. מה אורך הגובה?',
      tip: 'הגובה הוא ניצב, לא היתר. חצי הבסיס הוא 5 ס״מ, והיתר 10 ס״מ. השתמש בפיתגורס.',
      btn: 'המשך ←', win: 'נכון. הגובה החיובי הוא 5 כפול שורש שלוש ס״מ.',
      wrongSay: 'רבע את היתר ואת חצי הבסיס; החסר כדי למצוא את ריבוע הגובה, ואז הוצא שורש חיובי.',
      opts: [
        { t: m('10√3') + ' ס״מ', f: 'זה כפול הגובה הנכון. בנוסחת הגובה משתמשים במחצית הצלע כפול שורש שלוש.' },
        { t: m('5√3') + ' ס״מ', c: true, f: m('h² = 10² − 5² = 100 − 25 = 75') + ', ולכן ' + m('h = √75 = 5√3') + ' ס״מ. בוחרים שורש חיובי כי מדובר באורך.' },
        { t: m('5') + ' ס״מ', f: '5 הוא חצי הבסיס, לא הגובה. פיתגורס נותן ריבוע גובה 75, לא 25.' },
        { t: m('√50') + ' ס״מ', f: 'ריבוע הגובה אינו 50: חצי הבסיס הוא 5, וריבועו 25. לכן ' + m('100 − 25 = 75') + ', ולא חצי מ־100.' }
      ],
      hints: ['הגובה הוא גם תיכון, לכן הוא מחלק את הצלע 10 לשני חלקים של 5 ס״מ.', 'במשולש ישר־זווית עם יתר 10 וניצב 5: ' + m('h² + 5² = 10²') + '.']
    },
    {
      mode: 'quiz', tA: 'מהגובה בחזרה לשטח',
      sub: 'גובהו של משולש שווה־צלעות הוא ' + m('4√3') + ' ס״מ. מה שטחו?',
      tip: 'הגובה הוא מחצית הצלע כפול שורש שלוש. מצא קודם את הצלע, ואז חשב מחצית מכפלת הבסיס בגובה.',
      btn: 'לסיכום ←', win: 'מצוין. הצלע היא 8 ס״מ, ושטח המשולש 16 כפול שורש שלוש סמ״ר.',
      wrongSay: 'אל תשתמש בגובה כאילו היה בסיס. צריך למצוא את הצלע ולזכור את המחצית בנוסחת שטח משולש.',
      opts: [
        { t: m('32√3') + ' סמ״ר', f: 'זהו הבסיס 8 כפול הגובה 4√3 בלי המחצית. שטח משולש הוא מחצית המכפלה.' },
        { t: m('8√3') + ' סמ״ר', f: 'זה חצי מהשטח הנכון. הצלע היא 8, ולכן מחצית מכפלת 8 בגובה 4√3 היא 16√3; אין לחלק שוב בשתיים.' },
        { t: m('16√3') + ' סמ״ר', c: true, f: 'אם הגובה ' + m('4√3') + ', מחצית הצלע היא 4 והצלע 8 ס״מ. מחצית מכפלת ' + m('8 · 4√3 = 32√3') + ' היא ' + m('16√3') + ' סמ״ר.' },
        { t: m('48') + ' סמ״ר', f: m('(4√3)² = 48') + ' הוא ריבוע הגובה, לא שטח המשולש. השטח צריך בסיס 8 וגובה 4√3, עם מחצית.' }
      ],
      hints: ['הגובה 4√3 הוא מחצית הצלע כפול √3. לכן מחצית הצלע היא 4 ס״מ.', 'הצלע היא 8 ס״מ. חשב מחצית מכפלת 8 בגובה 4√3.']
    },
    {
      mode: 'finish', tA: 'שלוש צלעות — דרך שלמה לחישוב',
      sub: 'קישרת שלוש זוויות של 60°, בנייה עם שלושה תפקידים, פיתגורס ושטח מדויק.',
      tip: 'כל הכבוד. בכל פעם ציינת את התנאי שווה־צלעות, והשתמשת בנתון כדי להצדיק את הבנייה ואת החישוב.',
      cue: 'אפשר לתרגל שוב או להתחיל מחדש', btn: 'שחק שוב ↻',
      finalLead: 'במשולש שווה־צלעות שצלעו a חיובית:',
      formula: m('∠A = ∠B = ∠C = 60°') + ' · הגובה הוא גם תיכון וחוצה זווית. הגובה הוא מחצית ' + m('a√3') + ', והשטח הוא רבע ' + m('a²√3') + '.'
    }
  ];

  window.NoamGame.boot({
    slug: 'equilateral-triangle-grade9', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'שלוש זוויות של שישים מעלות', math: '2x + 10 = 60 ⇒ x = 25' },
      { step: 4, name: 'גובה שהוא תיכון וחוצה זווית', math: 'BD = DC = 7 · ∠BAD = 30°' },
      { step: 6, name: 'חישוב גובה בעזרת חצי הבסיס', math: 'h² = 100 − 25 = 75' },
      { step: 7, name: 'מציאת צלע ושטח מתוך גובה', math: 'h = 4√3 ⇒ a = 8 ⇒ S = 16√3' }
    ]
  });
}());
