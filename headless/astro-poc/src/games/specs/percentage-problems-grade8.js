/** בעיות אחוזים: חלק, שלם ואחוז; מחיר מקורי; הנחה וקופון. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var MUTED = '#475569';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rounded(v) { return Math.round(v * 100) / 100; }
  function num(v) { var r = rounded(v); return r < 0 ? '−' + Math.abs(r) : String(r); }
  function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
  function mathSvg(id, x, y, text, size, colour, anchor) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebSvg(x, y, text) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif" font-size="14" font-weight="700" fill="' + MUTED + '">' + text + '</text>';
  }
  function handleMarkup(id, label, lo, hi, value) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + value + '" style="cursor:grab">'
      + '<circle r="32" fill="transparent"/><circle r="9" fill="#ffffff" stroke="' + PAL.main + '" stroke-width="4"/></g>';
  }
  function ruler(y, labels) {
    var out = '<line x1="50" y1="' + y + '" x2="350" y2="' + y + '" stroke="' + PAL.ink + '" stroke-width="2"/>';
    labels.forEach(function (t, k) {
      var x = 50 + 300 * k / (labels.length - 1);
      out += '<line x1="' + x + '" y1="' + (y - 5) + '" x2="' + x + '" y2="' + (y + 5) + '" stroke="' + PAL.ink + '"/>' + mathSvg('', x, y + 22, t, 13, MUTED);
    });
    return out;
  }
  function stepBtn(key, d, label) {
    return '<button type="button" data-key="' + key + '" data-delta="' + d + '" style="min-height:44px;min-width:44px;flex-shrink:0" aria-label="' + (d < 0 ? 'הקטן' : 'הגדל') + ' את ' + label + ' ב־' + m(String(Math.abs(d))) + '">' + (d > 0 ? '+' + d : '−' + Math.abs(d)) + '</button>';
  }
  function stepper(key, label, deltas) {
    return '<div class="stepper" dir="ltr" style="margin-top:8px"><div class="unit" dir="ltr" style="padding:6px;gap:5px;max-width:100%;flex-wrap:wrap;justify-content:center">'
      + '<span dir="rtl" style="font:700 12px Heebo,sans-serif;flex-basis:100%;text-align:center">' + label + '</span>'
      + deltas.filter(function (d) { return d < 0; }).map(function (d) { return stepBtn(key, d, label); }).join('')
      + '<bdi class="var math" dir="ltr" data-value="' + key + '" style="min-width:56px" aria-live="polite"></bdi>'
      + deltas.filter(function (d) { return d > 0; }).map(function (d) { return stepBtn(key, d, label); }).join('') + '</div></div>';
  }
  function bindButtons(box, setter) {
    box.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () { setter(Number(b.getAttribute('data-delta'))); });
    });
  }
  function bindKeys(handle, get, set, lo, hi, small, big) {
    handle.addEventListener('keydown', function (e) {
      var d = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = small;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -small;
      else if (e.key === 'PageUp') d = big;
      else if (e.key === 'PageDown') d = -big;
      else if (e.key === 'Home') { e.preventDefault(); set(lo); return; }
      else if (e.key === 'End') { e.preventDefault(); set(hi); return; }
      else return;
      e.preventDefault(); set(get() + d);
    });
  }
  function award(ctx) { ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }

  /* Shared slider scene: a handle on a bar, step buttons, keys, drag and an explicit check. */
  function sliderScene(ctx, o) {
    var v = o.start, checked = false, done = false;
    ctx.draw(o.svg + handleMarkup('hd', o.label, o.lo, o.hi, v));
    var handle = ctx.el('hd');
    var box = ctx.extra(stepper('v', o.name, o.deltas));
    ctx.register('controls', box);
    function update() {
      handle.setAttribute('transform', 'translate(' + (50 + 300 * v / o.hi) + ' ' + o.y + ')');
      handle.setAttribute('aria-valuenow', v);
      handle.setAttribute('aria-valuetext', num(v) + o.unit);
      box.querySelector('[data-value="v"]').textContent = num(v) + o.unit;
      o.draw(v);
      ctx.caption(o.cap(v));
      if (checked) {
        var good = v === o.target;
        ctx.note(o.say(v), good ? 'good' : undefined);
        if (good && !done) { done = true; award(ctx); }
      } else {
        ctx.note(o.live(v));
      }
    }
    function setV(value, isCheck) {
      var nv = clamp(Math.round(value / o.step) * o.step, o.lo, o.hi);
      if (nv !== v) checked = false;
      v = nv; ctx.sfx('tick'); update();
    }
    bindButtons(box, function (d) { setV(v + d); });
    bindKeys(handle, function () { return v; }, setV, o.lo, o.hi, o.step, o.big);
    ctx.drag(handle, { move: function (x) { var nv = clamp(Math.round((x - 50) / 300 * o.hi / o.step) * o.step, o.lo, o.hi); if (nv !== v) checked = false; v = nv; update(); }, end: function () { update(); } });
    ctx.button('בדוק', function () { checked = true; ctx.sfx('click'); update(); }, { id: 'checkBtn', target: 'check' });
    update();
  }

  function partScene(ctx) {
    sliderScene(ctx, {
      lo: 0, hi: 100, step: 1, big: 5, start: 0, y: 105, unit: '%', target: 15,
      deltas: [-5, -1, 1, 5], name: 'האחוז',
      label: 'האחוז מתוך 360 שקלים; בגרירה, בכפתורים או בחיצים. מקשי עמוד משנים בחמש נקודות אחוז',
      svg: hebSvg(201, 26, 'השלם: כל המחיר') + mathSvg('', 350, 70, '360 ₪', 16, PAL.dark)
        + '<rect x="50" y="90" width="300" height="30" rx="5" fill="' + PAL.line + '" opacity=".45"/>'
        + '<rect id="partBar" x="50" y="90" width="0" height="30" rx="5" fill="' + PAL.main + '"/>'
        + ruler(150, ['0%', '50%', '100%']),
      draw: function (v) { ctx.el('partBar').setAttribute('width', 3 * v); },
      cap: function (v) { return m('360 · ' + v + ' ÷ 100 = ' + num(360 * v / 100)); },
      live: function () { return 'הגדר את האחוז הנדרש ולחץ "בדוק". החלק הוא האחוז מתוך השלם, לא מספר שקלים.'; },
      say: function (v) {
        if (v === 15) return 'נכון: ' + m('15%') + ' מתוך ' + m('360') + ' הם ' + m('360 · 15 ÷ 100 = 54') + ' ₪.';
        return 'ב־' + m(v + '%') + ' מקבלים ' + m(num(360 * v / 100)) + ' ₪, לא ' + m('54') + '. מחפשים ' + m('15%') + ' מהשלם ' + m('360') + '.';
      }
    });
  }

  function wholeScene(ctx) {
    sliderScene(ctx, {
      lo: 100, hi: 400, step: 1, big: 10, start: 200, y: 105, unit: '', target: 240,
      deltas: [-10, -1, 1, 10], name: 'השלם',
      label: 'גודל השלם; בגרירה, בכפתורים או בחיצים. מקשי עמוד משנים בעשר',
      svg: hebSvg(201, 26, 'מחפשים שלם ש־35% ממנו הם 84')
        + '<rect x="50" y="90" width="300" height="30" rx="5" fill="' + PAL.line + '" opacity=".45"/>'
        + '<rect id="wholeBar" x="50" y="90" width="150" height="30" rx="5" fill="' + PAL.main + '" opacity=".35"/>'
        + '<rect id="partBar" x="50" y="90" width="0" height="30" rx="5" fill="' + PAL.main + '"/>'
        + ruler(150, ['0', '100', '200', '300', '400']),
      draw: function (v) {
        ctx.el('wholeBar').setAttribute('width', 300 * v / 400);
        ctx.el('partBar').setAttribute('width', 300 * v / 400 * 0.35);
      },
      cap: function (v) { return 'שלם ' + m(String(v)) + ' · ' + m('35% · ' + v + ' = ' + num(v * 35 / 100)); },
      live: function (v) {
        return v === 200 ? 'אם השלם ' + m('200') + ', ' + m('35%') + ' ממנו הם ' + m('70') + '. צריך ' + m('84') + ', לכן השלם גדול יותר. לחץ "בדוק" כשמצאת.'
          : 'מצא שלם ש־' + m('35%') + ' ממנו נותנים בדיוק ' + m('84') + ', ולחץ "בדוק".';
      },
      say: function (v) {
        if (v === 240) return 'נכון: ' + m('84 ÷ 0.35 = 240') + '. בדיקה: ' + m('240 · 0.35 = 84') + '.';
        return 'בשלם ' + m(String(v)) + ' ' + m('35%') + ' הם ' + m(num(v * 35 / 100)) + ', ' + (v * 35 / 100 < 84 ? 'פחות מ־' : 'יותר מ־') + m('84') + '. ' + (v < 240 ? 'הגדל' : 'הקטן') + ' את השלם.';
      }
    });
  }

  function originalScene(ctx) {
    sliderScene(ctx, {
      lo: 100, hi: 400, step: 5, big: 10, start: 180, y: 105, unit: '', target: 240,
      deltas: [-10, -5, 5, 10], name: 'המחיר המקורי',
      label: 'המחיר המקורי בשקלים; בגרירה, בכפתורים או בחיצים. מקשי עמוד משנים בעשר',
      svg: hebSvg(201, 26, 'אחרי 25% הנחה שילמו 180 ₪')
        + '<rect x="50" y="90" width="300" height="30" rx="5" fill="' + PAL.line + '" opacity=".45"/>'
        + '<rect id="paidBar" x="50" y="90" width="0" height="30" rx="5" fill="' + PAL.good + '"/>'
        + '<line x1="' + (50 + 300 * 180 / 400) + '" y1="78" x2="' + (50 + 300 * 180 / 400) + '" y2="130" stroke="' + PAL.dark + '" stroke-width="2" stroke-dasharray="5 4"/>'
        + mathSvg('', 50 + 300 * 180 / 400, 70, '180', 14, PAL.dark)
        + ruler(160, ['0', '100', '200', '300', '400']),
      draw: function (v) { ctx.el('paidBar').setAttribute('width', 300 * v * 0.75 / 400); },
      cap: function (v) { return 'מחיר מקורי ' + m(String(v)) + ': ' + m(v + ' · 0.75 = ' + num(v * 0.75)); },
      live: function () { return 'ההנחה נלקחת מהמחיר המקורי. בחר מחיר מקורי ש־' + m('75%') + ' ממנו הם ' + m('180') + ', ולחץ "בדוק".'; },
      say: function (v) {
        if (v === 240) return 'נכון: אחרי הנחה משלמים ' + m('75%') + ' מהמקור, ולכן ' + m('180 ÷ 0.75 = 240') + ' ₪.';
        if (v === 225) return m('225 · 0.75 = 168.75') + ', לא ' + m('180') + '. הוספת ' + m('25%') + ' ל־' + m('180') + ' היא טעות: ההנחה נלקחה מהמחיר המקורי, לא מהמחיר ששולם.';
        return m(v + ' · 0.75 = ' + num(v * 0.75)) + ', לא ' + m('180') + '. ' + (v < 240 ? 'הגדל' : 'הקטן') + ' את המחיר המקורי.';
      }
    });
  }

  function orderScene(ctx) {
    var pos = 0, seen = [false, false], done = false;
    var chains = ['250 · 0.8 = 200 → 200 − 20 = 180', '250 − 20 = 230 → 230 · 0.8 = 184'];
    var names = ['הנחה קודם', 'קופון קודם'];
    function card(k) {
      var y = 48 + 100 * k;
      return '<rect id="card' + k + '" x="64" y="' + y + '" width="300" height="76" rx="8" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + hebSvg(214, y + 24, names[k]) + mathSvg('chain' + k, 214, y + 54, '?', 14, PAL.ink);
    }
    ctx.draw(hebSvg(201, 26, 'מחיר 250 ₪, הנחה 20% וקופון 20 ₪') + card(0) + card(1)
      + handleMarkup('hd', 'סדר הפעולות: מעלה הנחה קודם, מטה קופון קודם; בגרירה, בכפתורים או בחיצים', 0, 1, 0));
    var handle = ctx.el('hd');
    function update() {
      handle.setAttribute('transform', 'translate(30 ' + (86 + 100 * pos) + ')');
      handle.setAttribute('aria-valuenow', pos);
      handle.setAttribute('aria-valuetext', names[pos]);
      [0, 1].forEach(function (k) {
        ctx.el('chain' + k).textContent = seen[k] ? chains[k] : '?';
        ctx.el('card' + k).setAttribute('stroke', pos === k ? PAL.main : PAL.line);
        ctx.el('card' + k).setAttribute('stroke-width', pos === k ? 4 : 2);
      });
      var both = seen[0] && seen[1];
      ctx.caption(seen[0] && seen[1] ? m('180') + ' מול ' + m('184')
        : 'סדר נבחר: ' + names[pos]);
      ctx.note(done ? 'נכון: ' + m('250 · 0.8 − 20 = 180') + ' זול מ־' + m('(250 − 20) · 0.8 = 184') + '. כשההנחה באה קודם, הקופון מוריד ' + m('20') + ' ₪ מלאים; כשהקופון קודם, ' + m('20') + ' ₪ מקטינים גם את בסיס האחוזים וההנחה קטנה ב־' + m('4') + ' ₪.'
        : both ? 'ראית שני סדרים: ' + m('180') + ' ו־' + m('184') + '. עכשיו בחר איזה סדר זול יותר.'
          : 'הצג את שני הסדרים (כפתורים, חיצים או גרירה) ורק אז בחר את הזול.');
    }
    function setPos(v) { pos = clamp(Math.round(v), 0, 1); seen[pos] = true; ctx.sfx('tick'); update(); }
    bindKeys(handle, function () { return pos; }, setPos, 0, 1, 1, 1);
    ctx.drag(handle, { move: function (x, y) { pos = y > 136 ? 1 : 0; seen[pos] = true; update(); }, end: update });
    ctx.button('הנחה קודם', function () { setPos(0); }, { id: 'ord0', target: 'controls' });
    ctx.button('קופון קודם', function () { setPos(1); }, { id: 'ord1' });
    function choose(k) {
      ctx.sfx('click');
      if (!(seen[0] && seen[1])) { ctx.note('קודם הצג את שני הסדרים ורק אז בחר.'); return; }
      if (k === 0) { done = true; update(); award(ctx); }
      else ctx.note('הסדר "קופון קודם" נותן ' + m('184') + ' ₪, ו"הנחה קודם" נותן ' + m('180') + ' ₪. בחר את הסכום הנמוך יותר.');
    }
    ctx.button('הזול יותר: הנחה קודם', function () { choose(0); }, { id: 'pick0' });
    ctx.button('הזול יותר: קופון קודם', function () { choose(1); }, { id: 'pick1' });
    update();
  }

  var steps = [
    {
      mode: 'intro', tA: 'בלשי השלם', sub: 'לפני שמחשבים, שואלים: מהו השלם?',
      tip: 'שלום, אני אליהו. בכל בעיית אחוזים יש חלק, שלם ואחוז. אחד מהם הנעלם, ואנחנו מזהים אותו קודם.',
      emoji: '🧾', eq: m('15% · 360 ÷ 100 = 54'),
      note: 'חלק = שלם · אחוז ÷ 100. אחוזים הם תמיד מהשלם המתאים, ואינם שקלים. בכל סצנה אפשר לגרור, ללחוץ על כפתורי המסך, או להשתמש במקלדת: Tab, Enter, רווח וחיצים.',
      cue: 'מוכן לחקור את הקבלה?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מוצאים חלק',
      sub: 'מצא ' + m('15%') + ' מ־' + m('360') + ' ₪. גרור את הידית, לחץ על כפתורי האחוז או השתמש בחיצים, ואז לחץ "בדוק".',
      tip: 'הזז את הידית ותראה כמה שקלים הם החלק. הסצנה נפתרת רק כשהאחוז נכון ולחצת "בדוק".',
      aspect: [402, 190], alt: 'פס של 360 שקלים עם חלק צבוע וידית אחוז על סרגל אפס עד מאה אחוז',
      cue: 'הגדר 15% ולחץ "בדוק"', cueDone: 'מצאת את החלק. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'controls', text: 'שנה את האחוז בכפתורים, בחיצים או בגרירה, ולחץ "בדוק".' }, setup: partScene
    },
    {
      mode: 'quiz', tA: 'כמה זה?', sub: 'כמה הם ' + m('15%') + ' מ־' + m('360') + '?',
      tip: 'חלק = שלם כפול האחוז העשרוני.', btn: 'המשך ←',
      win: 'נכון. כפלת את השלם ב־' + m('0.15') + '.', wrongSay: 'האחוז הוא כפולה של השלם, לא מספר שמחברים או מחסרים.',
      opts: [
        { t: m('54'), c: true, f: 'נכון: ' + m('360 · 15 ÷ 100 = 54') + '.' },
        { t: m('15'), f: 'החזרת את המספר שבאחוז. ' + m('15%') + ' הוא חלק מהשלם ' + m('360') + ', לא ' + m('15') + ' יחידות.' },
        { t: m('345'), f: 'חיסרת ' + m('15') + ' מ־' + m('360') + ' כאילו האחוז הוא שקלים. האחוז נלקח מהשלם.' },
        { t: m('24'), f: 'חילקת ' + m('360') + ' ב־' + m('15') + '. צריך להכפיל ב־' + m('0.15') + '.' }
      ],
      hints: ['הפוך ' + m('15%') + ' למספר עשרוני.', 'חלק = שלם כפול אחוז.', 'חשב ' + m('360 · 0.15') + '.']
    },
    {
      mode: 'scene', tA: 'מוצאים את השלם',
      sub: m('35%') + ' מהשלם הם ' + m('84') + '. שנה את השלם בגרירה, בכפתורים או בחיצים, ולחץ "בדוק".',
      tip: 'כאן החלק ידוע והשלם חסר. הגדל או הקטן את השלם עד שהחלק מגיע ל־84.',
      aspect: [402, 190], alt: 'פס שלם בגודל משתנה וחלק של שלושים וחמישה אחוזים ממנו; סרגל מאפס עד ארבע מאות',
      cue: 'מצא שלם ש־35% ממנו הם 84', cueDone: 'מצאת את השלם. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'controls', text: 'שנה את השלם ובדוק מה החלק של שלושים וחמישה אחוזים.' }, setup: wholeScene
    },
    {
      mode: 'quiz', tA: 'מהי הכמות?', sub: m('15%') + ' מהכמות הם ' + m('45') + '. מהי הכמות?',
      tip: 'החלק נתון ואנחנו מחפשים את השלם.', btn: 'המשך ←',
      win: 'נכון. חילקת את החלק באחוז העשרוני.', wrongSay: 'אל תחשב אחוז מהחלק. חפש את המספר שהחלק שייך אליו.',
      opts: [
        { t: m('300'), c: true, f: 'נכון: ' + m('45 ÷ 0.15 = 300') + '. בדיקה: ' + m('300 · 0.15 = 45') + '.' },
        { t: m('6.75'), f: 'חישבת ' + m('15%') + ' מ־' + m('45') + '. אבל ' + m('45') + ' כבר החלק, והשלם גדול ממנו.' },
        { t: m('60'), f: 'חיברת ' + m('45 + 15') + '. אחוז וכמות אינם דברים שמחברים.' },
        { t: m('675'), f: 'כפלת ' + m('45') + ' ב־' + m('15') + '. צריך לחלק ב־' + m('0.15') + ', לא להכפיל ב־' + m('15') + '.' }
      ],
      hints: ['השלם גדול מהחלק.', 'כתוב: שלם כפול ' + m('0.15') + ' שווה ' + m('45') + '.', 'חשב ' + m('45 ÷ 0.15') + '.']
    },
    {
      mode: 'scene', tA: 'המחיר לפני ההנחה',
      sub: 'אחרי ' + m('25%') + ' הנחה שילמו ' + m('180') + ' ₪. מצא את המחיר המקורי בגרירה, בכפתורים או בחיצים, ולחץ "בדוק".',
      tip: 'אחרי הנחה משלמים 75 אחוז מהמקור. ההנחה נלקחת מהמחיר המקורי.',
      aspect: [402, 190], alt: 'פס של מחיר מקורי משתנה ובתוכו הפס ששולם אחרי הנחה; קו מקווקו מסמן מאה ושמונים שקלים',
      cue: 'מצא מחיר מקורי ולחץ "בדוק"', cueDone: 'מצאת את המחיר המקורי. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'controls', text: 'שנה את המחיר המקורי ובדוק כמה משלמים אחרי הנחה.' }, setup: originalScene
    },
    {
      mode: 'quiz', tA: 'מחיר מקורי', sub: 'אחרי ' + m('20%') + ' הנחה שילמו ' + m('160') + ' ₪. מה המחיר המקורי?',
      tip: 'שילמו 80 אחוז מהמחיר המקורי.', btn: 'המשך ←',
      win: 'נכון. חילקת את מה ששולם ב־' + m('0.8') + '.', wrongSay: 'ההנחה נלקחה מהמחיר המקורי, והוא גדול ממה ששילמו.',
      opts: [
        { t: m('200') + ' ₪', c: true, f: 'נכון: ' + m('160 ÷ 0.8 = 200') + '. בדיקה: ' + m('200 · 0.8 = 160') + '.' },
        { t: m('192') + ' ₪', f: 'הוספת ' + m('20%') + ' ל־' + m('160') + '. ההנחה נלקחה מהמקור, לא ממה ששולם.' },
        { t: m('180') + ' ₪', f: 'הוספת ' + m('20') + ' ₪ ל־' + m('160') + ', כאילו האחוז הוא שקלים.' },
        { t: m('128') + ' ₪', f: 'חישבת עוד ' + m('20%') + ' הנחה על ' + m('160') + '. אבל המחיר המקורי גבוה מ־' + m('160') + '.' }
      ],
      hints: ['המחיר המקורי גבוה ממה ששולם.', 'שילמו ' + m('80%') + ' מהמקור.', 'חשב ' + m('160 ÷ 0.8') + '.']
    },
    {
      mode: 'scene', tA: 'הנחה וקופון',
      sub: 'מחיר ' + m('250') + ' ₪, הנחה ' + m('20%') + ' וקופון ' + m('20') + ' ₪. הצג את שני הסדרים בכפתורים, בחיצים או בגרירה, ואז בחר את הזול.',
      tip: 'הסדר משנה: הצג את שני הסדרים והשווה את התוצאות.',
      aspect: [402, 250], alt: 'שני כרטיסים: הנחה קודם וקופון קודם; ידית בצד בוחרת איזה סדר מוצג, וכל כרטיס מציג את החישוב',
      cue: 'הצג שני סדרים ובחר את הזול', cueDone: 'בחרת נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'controls', text: 'לחץ על שני הסדרים ובדוק איזו תוצאה נמוכה יותר.' }, setup: orderScene
    },
    {
      mode: 'quiz', tA: 'איזה סדר זול?', sub: 'מחיר ' + m('300') + ' ₪, הנחה ' + m('10%') + ' וקופון ' + m('30') + ' ₪. איזה סדר נותן מחיר נמוך יותר, ומה המחיר?',
      tip: 'חשב את שני הסדרים והשווה.', btn: 'לסיכום ←',
      win: 'נכון. הנחה קודם נותנת ' + m('240') + ' ₪, וקופון קודם ' + m('243') + ' ₪.', wrongSay: 'חשב כל סדר בנפרד: הנחה על המחיר, ואז הקופון, ולהפך.',
      opts: [
        { t: 'הנחה קודם, ' + m('240') + ' ₪', c: true, f: 'נכון: ' + m('300 · 0.9 − 30 = 240') + ' מול ' + m('(300 − 30) · 0.9 = 243') + '.' },
        { t: 'קופון קודם, ' + m('243') + ' ₪', f: 'זה אכן החישוב של קופון קודם, אבל הוא נותן יותר. ' + m('243') + ' גדול מ־' + m('240') + '.' },
        { t: 'שווה, ' + m('240') + ' ₪', f: 'הסדר משנה: קופון קודם מקטין את הבסיס ל־' + m('270') + ', ולכן ההנחה קטנה ל־' + m('27') + ' ₪.' },
        { t: 'הנחה קודם, ' + m('243') + ' ₪', f: 'הצמדת שגויה: ' + m('243') + ' הוא תוצאת קופון קודם. הנחה קודם נותנת ' + m('240') + '.' }
      ],
      hints: ['חשב בנפרד: הנחה ואז קופון.', 'ואז: קופון ואז הנחה.', 'השווה ' + m('300 · 0.9 − 30') + ' עם ' + m('(300 − 30) · 0.9') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת את בעיות האחוזים', sub: 'קודם מזהים שלם, אחר כך אחוז, ואז חלק.',
      tip: 'כל הכבוד. עכשיו אתה מזהה חלק, שלם ואחוז, ויודע שהסדר בהנחה וקופון משנה.',
      cue: 'אפשר לתרגל קבלה מסתורית או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'כדי למצוא חלק כופלים. כדי למצוא שלם מחלקים באחוז העשרוני. בהנחה משלמים אחוז מהמחיר המקורי. הנחה וקופון תלויים בסדר.',
      formula: 'חלק = שלם · ' + m('p ÷ 100')
    }
  ];

  window.NoamGame.boot({
    slug: 'percentage-problems-grade8', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'חלק מתוך שלם', math: '360 · 0.15 = 54' },
      { step: 4, name: 'מציאת השלם', math: '45 ÷ 0.15 = 300' },
      { step: 6, name: 'מחיר מקורי אחרי הנחה', math: '160 ÷ 0.8 = 200' },
      { step: 8, name: 'הנחה וקופון', math: '300 · 0.9 − 30 = 240' }
    ],
    bonus: {
      label: 'קבלה מסתורית', closeLabel: 'סגור את הקבלה', hint: 'קבל תרגיל חדש והזן תשובה בכפתורים.',
      setup: function (box, ctx) {
        var q = null, guess = 0;
        function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
        box.innerHTML = '<div class="bTitle">קבלה מסתורית</div><div class="bSub" data-sub></div>'
          + '<div class="bChip" data-chip dir="ltr"></div>' + stepper('g', 'תשובה', [-10, -1, 1, 10])
          + '<div class="bForms" data-forms hidden></div><div class="bOk" data-note role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">תרגיל חדש ↻</button>';
        var sub = box.querySelector('[data-sub]'), chip = box.querySelector('[data-chip]');
        var forms = box.querySelector('[data-forms]'), note = box.querySelector('[data-note]');
        function show() { box.querySelector('[data-value="g"]').textContent = String(guess); note.hidden = true; forms.hidden = true; }
        function roll() {
          var kind = Math.floor(Math.random() * 3);
          var base = 20 * (1 + Math.floor(Math.random() * 20));
          var p = pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75]);
          if (kind === 0) {
            q = { answer: base * p / 100, hint: 'כופלים את השלם באחוז העשרוני.', solution: base + ' · ' + p + ' ÷ 100 = ' + base * p / 100 };
            sub.innerHTML = 'כמה הם ' + bdi(p + '%') + ' מ־' + bdi(String(base)) + '?';
            chip.textContent = p + '% · ' + base + ' = ?';
          } else if (kind === 1) {
            q = { answer: base, hint: 'החלק קטן מהשלם: מחלקים באחוז העשרוני.', solution: base * p / 100 + ' ÷ ' + num(p / 100) + ' = ' + base };
            sub.innerHTML = bdi(p + '%') + ' מהכמות הם ' + bdi(String(base * p / 100)) + '. מהי הכמות?';
            chip.textContent = p + '% · ? = ' + base * p / 100;
          } else {
            var d = pick([10, 20, 25, 40, 50]);
            var paid = base * (100 - d) / 100;
            q = { answer: base, hint: 'המחיר המקורי גבוה ממה ששולם: מחלקים באחוז שנשאר.', solution: paid + ' ÷ ' + num((100 - d) / 100) + ' = ' + base };
            sub.innerHTML = 'אחרי ' + bdi(d + '%') + ' הנחה שילמו ' + bdi(paid + ' ₪') + '. מה המחיר המקורי?';
            chip.textContent = paid + ' = (100% − ' + d + '%) · ?';
          }
          guess = 0; show();
        }
        bindButtons(box, function (d) { guess = clamp(guess + d, 0, 1000); ctx.sfx('tick'); show(); });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var ok = guess === q.answer;
          note.hidden = false; note.style.color = ok ? PAL.good : '#b91c1c';
          note.textContent = ok ? 'נכון! זיהית נכון את החלק, השלם והאחוז.'
            : (guess > q.answer ? 'התשובה גדולה מדי. ' : 'התשובה קטנה מדי. ') + q.hint;
          ctx.sfx(ok ? 'correct' : 'error');
          if (ok) { forms.hidden = false; forms.innerHTML = bdi(q.solution); }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); roll(); });
        roll();
      }
    }
  });
}());
