/** תיבה וקובייה: פאות, מקצועות, קודקודים, נפח בשכבות, קובייה ומידה חסרה. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var U = 22;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function bdi(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
  /* Cabinet projection: the front is square, depth runs up and to the right. */
  function P(x, y, z) { return [44 + x * U + y * U * 0.5, 262 - z * U - y * U * 0.4]; }
  function poly(pts, fill, op) {
    return '<polygon points="' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ')
      + '" fill="' + fill + '" fill-opacity="' + (op || 1) + '" stroke="' + PAL.dark + '" stroke-width="1.8" stroke-linejoin="round"/>';
  }
  function seg(a, b, col, w, dash) {
    return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + col + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="5 4"' : '') + '/>';
  }
  function txt(x, y, t, size) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 16) + '" text-anchor="middle" fill="' + PAL.ink + '">' + t + '</text>';
  }

  function drawBox(d, o) {
    var a = d.a, b = d.b, c = d.c, k = o.marks, h = '', i;
    var F = [
      [P(0, 0, 0), P(a, 0, 0), P(a, 0, c), P(0, 0, c)],
      [P(0, b, 0), P(a, b, 0), P(a, b, c), P(0, b, c)],
      [P(a, 0, 0), P(a, b, 0), P(a, b, c), P(a, 0, c)],
      [P(0, 0, 0), P(0, b, 0), P(0, b, c), P(0, 0, c)],
      [P(0, 0, c), P(a, 0, c), P(a, b, c), P(0, b, c)],
      [P(0, 0, 0), P(a, 0, 0), P(a, b, 0), P(0, b, 0)]
    ];
    [1, 3, 5, 0, 2, 4].forEach(function (idx) {
      var seen = idx === 0 || idx === 2 || idx === 4;
      var hot = k && idx < k.f;
      h += poly(F[idx], hot ? PAL.warmSoft : (idx === 2 ? PAL.line : PAL.soft), seen ? 0.95 : 0.4);
    });
    if (o.grid) {
      for (i = 1; i < a; i++) h += seg(P(i, 0, 0), P(i, 0, c), PAL.dark, 1, 0) + seg(P(i, 0, c), P(i, b, c), PAL.dark, 1, 0);
      for (i = 1; i < c; i++) h += seg(P(0, 0, i), P(a, 0, i), PAL.dark, 1, 0) + seg(P(a, 0, i), P(a, b, i), PAL.dark, 1, 0);
      for (i = 1; i < b; i++) h += seg(P(a, i, 0), P(a, i, c), PAL.dark, 1, 0) + seg(P(0, i, c), P(a, i, c), PAL.dark, 1, 0);
    }
    if (k) {
      var E = [[P(0, 0, 0), P(a, 0, 0)], [P(a, 0, 0), P(a, b, 0)], [P(a, b, 0), P(0, b, 0)], [P(0, b, 0), P(0, 0, 0)],
        [P(0, 0, c), P(a, 0, c)], [P(a, 0, c), P(a, b, c)], [P(a, b, c), P(0, b, c)], [P(0, b, c), P(0, 0, c)],
        [P(0, 0, 0), P(0, 0, c)], [P(a, 0, 0), P(a, 0, c)], [P(a, b, 0), P(a, b, c)], [P(0, b, 0), P(0, b, c)]];
      var V = [P(0, 0, 0), P(a, 0, 0), P(a, b, 0), P(0, b, 0), P(0, 0, c), P(a, 0, c), P(a, b, c), P(0, b, c)];
      E.forEach(function (e, n) { if (n < k.e) h += seg(e[0], e[1], PAL.warm, 5, 0); });
      V.forEach(function (p, n) {
        h += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (n < k.v ? 6 : 3) + '" fill="' + (n < k.v ? PAL.warm : PAL.dark) + '" stroke="' + PAL.dark + '" stroke-width="1.5"/>';
      });
    }
    if (o.la) h += txt(P(a / 2, 0, 0)[0], 288, o.la, 16);
    if (o.lb) h += txt(P(a, b / 2, 0)[0] + 36, P(a, b / 2, 0)[1] + 6, o.lb, 14);
    if (o.lc) h += txt(26, P(0, 0, c / 2)[1] + 6, o.lc, 16);
    return h;
  }

  /* One scene engine for every solid: steppers, a drag handle and the judge. */
  function solid(ctx, cfg) {
    var v = cfg.vals, R = cfg.ranges, once = false, i, strip = cfg.strip(v);
    function dims() { return cfg.map ? cfg.map(v) : v; }
    var hr = R[cfg.hk];
    ctx.draw('<g id="sd"></g><g id="hd" tabindex="0" role="slider" aria-label="' + cfg.hlabel + '" aria-valuemin="' + hr[0] + '" aria-valuemax="' + hr[1] + '" aria-valuenow="' + v[cfg.hk] + '" aria-orientation="vertical" style="cursor:grab">'
      + '<rect x="-32" y="-32" width="64" height="64" rx="12" fill="transparent"/>'
      + '<circle r="13" fill="#fff" stroke="' + PAL.dark + '" stroke-width="3"/>'
      + '<path d="M-5 -3 L0 -8 L5 -3 M-5 3 L0 8 L5 3" fill="none" stroke="' + PAL.dark + '" stroke-width="2"/></g>');
    var html = '<div class="sceneStrip">';
    for (i = 0; i < strip.length; i++) html += '<div><b>' + strip[i][0] + '</b><span dir="ltr" data-s="' + i + '"></span></div>';
    html += '</div><div class="stepper" dir="ltr" style="gap:8px;margin-top:8px">';
    cfg.keys.forEach(function (it) {
      html += '<div class="unit" dir="ltr" style="gap:5px;padding:6px">' + bdi(it.k)
        + '<button type="button" id="' + cfg.id + it.k + 'Minus" data-k="' + it.k + '" data-d="-1" style="min-width:44px;min-height:44px" aria-label="הקטן את ' + it.label + '">−</button>'
        + '<bdi class="var math" dir="ltr" data-val="' + it.k + '" style="min-width:28px" aria-live="polite"></bdi>'
        + '<button type="button" id="' + cfg.id + it.k + 'Plus" data-k="' + it.k + '" data-d="1" style="min-width:44px;min-height:44px" aria-label="הגדל את ' + it.label + '">+</button></div>';
    });
    var box = ctx.extra(html + '</div>');
    ctx.register('ctl', box);
    var hd = ctx.el('hd');
    function render(acted) {
      var d = dims(), r, hp = P(d.a / 2, d.b / 2, d.c);
      ctx.el('sd').innerHTML = drawBox(d, cfg.draw(v, d));
      hd.setAttribute('transform', 'translate(' + hp[0] + ' ' + hp[1] + ')');
      hd.setAttribute('aria-valuenow', String(v[cfg.hk]));
      hd.setAttribute('aria-valuetext', String(v[cfg.hk]));
      cfg.keys.forEach(function (it) {
        box.querySelector('[data-val="' + it.k + '"]').textContent = String(v[it.k]);
        box.querySelector('#' + cfg.id + it.k + 'Minus').disabled = v[it.k] <= R[it.k][0];
        box.querySelector('#' + cfg.id + it.k + 'Plus').disabled = v[it.k] >= R[it.k][1];
      });
      cfg.strip(v).forEach(function (s, n) { box.querySelector('[data-s="' + n + '"]').textContent = s[1]; });
      ctx.caption(cfg.cap);
      r = cfg.judge(v);
      ctx.note(r.note, r.done ? 'good' : '');
      if (r.done && acted && !once) { once = true; ctx.sfx('correct'); ctx.solved(); }
    }
    box.querySelectorAll('[data-d]').forEach(function (bn) {
      bn.addEventListener('click', function () {
        var k = bn.getAttribute('data-k');
        v[k] = clamp(v[k] + Number(bn.getAttribute('data-d')), R[k][0], R[k][1]);
        render(true);
      });
    });
    function setH(x) { v[cfg.hk] = clamp(x, hr[0], hr[1]); render(true); }
    hd.addEventListener('keydown', function (e) {
      var dl = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (e.key === 'Home') { e.preventDefault(); setH(hr[0]); return; }
      if (e.key === 'End') { e.preventDefault(); setH(hr[1]); return; }
      if (!dl) return;
      e.preventDefault(); setH(v[cfg.hk] + dl);
    });
    var y0 = 0, h0 = 0;
    ctx.drag(hd, {
      start: function (x, y) { y0 = y; h0 = v[cfg.hk]; },
      move: function (x, y) { setH(h0 + Math.round((y0 - y) / U)); }
    });
    if (cfg.init) cfg.init(ctx, render);
    render(false);
  }

  function partsScene(ctx) {
    var mk = { f: 0, e: 0, v: 0 }, cap = { f: 6, e: 12, v: 8 };
    solid(ctx, {
      id: 'p', vals: { a: 3, b: 2, c: 4 }, ranges: { a: [1, 6], b: [1, 5], c: [1, 6] }, hk: 'c',
      hlabel: 'ידית הגובה; חצים משנים את הגובה ב־1',
      keys: [{ k: 'a', label: 'האורך' }, { k: 'b', label: 'הרוחב' }, { k: 'c', label: 'הגובה' }],
      cap: 'צבע חם מסמן את מה שנספר',
      draw: function (v) { return { marks: mk, la: 'a = ' + v.a, lb: 'b = ' + v.b, lc: 'c = ' + v.c }; },
      strip: function (v) {
        return [['פאות (יעד 6)', String(mk.f)], ['מקצועות (יעד 12)', String(mk.e)], ['קודקודים (יעד 8)', String(mk.v)], ['מידות a, b, c', v.a + ', ' + v.b + ', ' + v.c]];
      },
      judge: function (v) {
        var cube = v.a === v.b && v.b === v.c, all = mk.f === cap.f && mk.e === cap.e && mk.v === cap.v;
        if (all && cube) return { done: true, note: 'מעולה: ' + m('6') + ' פאות, ' + m('12') + ' מקצועות, ' + m('8') + ' קודקודים. ושלוש המידות שוות, אז זו קובייה.' };
        if (all) return { note: 'ספרת הכול. עכשיו כוון את שלוש המידות להיות שוות: ' + m('a = b = c') + ', וקבל קובייה.' };
        if (cube) return { note: 'זו כבר קובייה: כל המקצועות שווים. נשאר לסמן ' + m('6') + ' פאות, ' + m('12') + ' מקצועות ו־' + m('8') + ' קודקודים.' };
        return { note: 'סמן בכפתורים ' + m('6') + ' פאות, ' + m('12') + ' מקצועות ו־' + m('8') + ' קודקודים, וכוון את המידות לקובייה.' };
      },
      init: function (c, render) {
        [['סמן פאה', 'f'], ['סמן מקצוע', 'e'], ['סמן קודקוד', 'v']].forEach(function (it) {
          c.button(it[0], function () { mk[it[1]] = Math.min(cap[it[1]], mk[it[1]] + 1); render(true); }, { id: 'mark' + it[1] });
        });
        c.button('אפס ספירה', function () { mk.f = 0; mk.e = 0; mk.v = 0; render(true); }, { id: 'markReset', ghost: true });
      }
    });
  }

  function layersScene(ctx) {
    var gotA = false, gotB = false;
    solid(ctx, {
      id: 'l', vals: { a: 2, b: 2, c: 1 }, ranges: { a: [1, 6], b: [1, 5], c: [1, 6] }, hk: 'c',
      hlabel: 'ידית מספר השכבות; חצים מוסיפים או מורידים שכבה',
      keys: [{ k: 'a', label: 'האורך' }, { k: 'b', label: 'הרוחב' }, { k: 'c', label: 'מספר השכבות' }],
      cap: 'כל קובייה קטנה היא יחידת נפח אחת',
      draw: function (v) { return { grid: true, la: 'a = ' + v.a, lb: 'b = ' + v.b, lc: 'c = ' + v.c }; },
      strip: function (v) {
        return [['קוביות בשכבה', v.a + ' · ' + v.b + ' = ' + v.a * v.b], ['שכבות', String(v.c)], ['נפח', 'V = ' + v.a * v.b + ' · ' + v.c + ' = ' + v.a * v.b * v.c]];
      },
      judge: function (v) {
        var vol = v.a * v.b * v.c, key = [v.a, v.b, v.c].sort().join(',');
        if (vol === 60) {
          if (v.a === 5 && v.b === 3 && v.c === 4) gotA = true;
          else if (key !== '3,4,5') gotB = true;
        }
        if (gotA && gotB) return { done: true, note: 'מצאת שתי תיבות בנפח ' + m('60') + ': בסיס ' + m('5 · 3') + ' עם ' + m('4') + ' שכבות, וגם צירוף אחר. שני בניות שונות, אותו נפח.' };
        if (vol === 60 && gotA) return { note: 'בסיס ' + m('5 · 3 = 15') + ' ו־' + m('4') + ' שכבות נותנים ' + m('60') + '. עכשיו מצא תיבה אחרת בנפח ' + m('60') + '.' };
        if (vol === 60 && gotB) return { note: 'צירוף אחר בנפח ' + m('60') + '. נשאר לבנות בסיס ' + m('5 · 3') + ' עם ' + m('4') + ' שכבות.' };
        if (vol === 60) return { note: 'נפח ' + m('60') + ', אבל זו אותה תיבה בסדר אחר של מידות. בנה בסיס ' + m('5 · 3') + ' עם ' + m('4') + ' שכבות, או צירוף שונה.' };
        return { note: 'הנפח כרגע ' + m(String(vol)) + '. כוון לנפח ' + m('60') + ': שכבה אחת כפול מספר השכבות.' };
      }
    });
  }

  function cubeScene(ctx) {
    solid(ctx, {
      id: 'c', vals: { a: 2 }, ranges: { a: [1, 6] }, hk: 'a',
      hlabel: 'ידית הצלע של הקובייה; חצים משנים את הצלע ב־1',
      keys: [{ k: 'a', label: 'הצלע' }],
      cap: 'בקובייה כל שלוש המידות שוות',
      map: function (v) { return { a: v.a, b: v.a, c: v.a }; },
      draw: function (v) { return { grid: true, la: 'a = ' + v.a, lb: 'a = ' + v.a, lc: 'a = ' + v.a }; },
      strip: function (v) {
        return [['קוביות בשכבה', v.a + ' · ' + v.a + ' = ' + v.a * v.a], ['שכבות', String(v.a)], ['נפח', 'V = ' + v.a + ' · ' + v.a + ' · ' + v.a + ' = ' + v.a * v.a * v.a]];
      },
      judge: function (v) {
        var vol = v.a * v.a * v.a;
        if (v.a === 4) return { done: true, note: 'הצלע ' + m('4') + ': ' + m('4 · 4 · 4 = 64') + '. הגעת בדיוק לנפח ' + m('64') + ' סמ״ק.' };
        return { note: 'הנפח כרגע ' + m(String(vol)) + ', ' + (vol < 64 ? 'קטן' : 'גדול') + ' מדי. היעד ' + m('64') + ': כוון את הצלע ובדוק ' + m('a · a · a') + '.' };
      }
    });
  }

  function missingScene(ctx) {
    solid(ctx, {
      id: 'm', vals: { c: 1 }, ranges: { c: [1, 6] }, hk: 'c',
      hlabel: 'מכסה התיבה; חצים מוסיפים או מורידים שכבה',
      keys: [{ k: 'c', label: 'הגובה' }],
      cap: 'בכל שכבה יש 32 קוביות; כמה שכבות צריך עד נפח 96',
      map: function (v) { return { a: 8, b: 4, c: v.c }; },
      draw: function (v) { return { grid: true, la: 'a = 8', lb: 'b = 4', lc: 'c = ' + v.c }; },
      strip: function (v) {
        return [['קוביות בשכבה', '8 · 4 = 32'], ['שכבות', String(v.c)], ['נפח', 'V = 32 · ' + v.c + ' = ' + 32 * v.c]];
      },
      judge: function (v) {
        var vol = 32 * v.c;
        if (v.c === 3) return { done: true, note: 'שלוש שכבות של ' + m('32') + ': ' + m('8 · 4 · 3 = 96') + '. הגובה החסר הוא ' + m('3') + ' ס״מ.' };
        return { note: 'הנפח כרגע ' + m(String(vol)) + ', ' + (vol < 96 ? 'פחות' : 'יותר') + ' מ־' + m('96') + '. חשב כמה פעמים ' + m('32') + ' נכנס ב־' + m('96') + '.' };
      }
    });
  }

  var steps = [
    {
      mode: 'intro', tA: 'תיבה וקובייה', sub: 'סופרים פאות, בונים שכבות ומוצאים נפח.',
      tip: 'שלום, אני אליהו. נבנה תיבה, נספור קוביות יחידה ונגלה איך נפח נולד מכפל.',
      emoji: '📦', eq: m('V = a · b · c'),
      note: 'בתיבה שלוש מידות: אורך, רוחב וגובה. קובייה היא תיבה שכל מידותיה שוות. את הנפח סופרים בקוביות יחידה.',
      cue: 'בוא נבנה ונגלה', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'פאות, מקצועות וקודקודים', sub: 'סמן בכפתורים את כל הפאות, המקצועות והקודקודים. אחר כך כוון את שלוש המידות לשוות: גרירת הידית, כפתורי + ו־−, או מקלדת: Tab לידית וחיצים.',
      tip: 'לתיבה שש פאות מלבניות. מידות שוות בכל שלושת הכיוונים הופכות אותה לקובייה.',
      aspect: [402, 300], alt: 'תיבה בהיטל אלכסוני עם ידית גובה; פאות, מקצועות וקודקודים שנספרו צבועים בצבע חם',
      cue: 'סמן 6 פאות, 12 מקצועות, 8 קודקודים וקבל קובייה', cueDone: 'ספרת הכול ובנית קובייה. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'לחץ על כפתורי הסימון, ושנה מידות בכפתורי + ו־− או בחיצים.' }, setup: partsScene
    },
    {
      mode: 'quiz', tA: 'מקצועות התיבה', sub: 'כמה מקצועות יש לתיבה?',
      tip: 'מקצוע הוא הקו שבו נפגשות שתי פאות. ספור לפי שלושת הכיוונים.', btn: 'המשך ←',
      win: 'נכון. ארבעה מקצועות בכל כיוון, ושלושה כיוונים.', wrongSay: 'בדוק מה בדיוק ספרת: פאות, מקצועות או קודקודים.',
      opts: [
        { t: m('12'), c: true, f: 'נכון: ארבעה מקצועות באורך, ארבעה ברוחב וארבעה בגובה, ' + m('3 · 4 = 12') + '.' },
        { t: m('6'), f: m('6') + ' הוא מספר הפאות של התיבה, לא המקצועות.' },
        { t: m('8'), f: m('8') + ' הוא מספר הקודקודים, הפינות של התיבה, לא המקצועות.' },
        { t: m('24'), f: 'ספרת כל מקצוע פעמיים: ' + m('2 · 12 = 24') + '. כל מקצוע שייך לשתי פאות אבל נספר פעם אחת.' }
      ],
      hints: ['מקצוע הוא קו שבו שתי פאות נפגשות.', 'ארבעה מקצועות למעלה, ארבעה למטה, וארבעה אנכיים.', 'חבר ' + m('4 + 4 + 4') + '.']
    },
    {
      mode: 'scene', tA: 'בונים נפח בשכבות', sub: 'בנה תיבה בנפח ' + m('60') + ' סמ״ק עם בסיס ' + m('5 · 3') + ' ו־' + m('4') + ' שכבות, ואז מצא עוד צירוף בנפח ' + m('60') + '. גרירה, כפתורי + ו־−, או מקלדת: Tab לידית וחיצים.',
      tip: 'שכבה אחת היא אורך כפול רוחב קוביות. מספר השכבות הוא הגובה.',
      aspect: [402, 300], alt: 'תיבה בנויה מקוביות יחידה בהיטל אלכסוני, עם ידית על הפאה העליונה לשינוי מספר השכבות',
      cue: 'בנה נפח 60 פעמיים, בשני צירופים', cueDone: 'מצאת שני צירופים לנפח שישים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'שנה את האורך והרוחב בכפתורים, ואת השכבות בגרירה, בכפתורים או בחיצים.' }, setup: layersScene
    },
    {
      mode: 'quiz', tA: 'נפח תיבה', sub: 'תיבה באורך ' + m('5') + ', ברוחב ' + m('3') + ' ובגובה ' + m('4') + ' ס״מ. מה נפחה?',
      tip: 'נפח הוא מספר הקוביות בכל השכבות, לא רק בשכבה אחת.', btn: 'המשך ←',
      win: 'נכון. שכבה של חמש עשרה קוביות, וארבע שכבות.', wrongSay: 'בדוק אם כפלת את שלוש המידות.',
      opts: [
        { t: m('60') + ' סמ״ק', c: true, f: 'נכון: ' + m('5 · 3 · 4 = 15 · 4 = 60') + '.' },
        { t: m('12') + ' סמ״ק', f: 'חיברת ' + m('5 + 3 + 4 = 12') + '. חיבור נותן אורך של מקצועות, לא נפח. נפח הוא מספר הקוביות, לכן כופלים.' },
        { t: m('15') + ' סמ״ק', f: m('5 · 3 = 15') + ' הוא מספר הקוביות בשכבה אחת בלבד. נפח סופר את כל השכבות, אז כופלים גם בגובה.' },
        { t: m('94') + ' סמ״ק', f: m('94') + ' הוא שטח כל הפאות: ' + m('2 · (15 + 20 + 12) = 94') + ' בסמ״ר. השאלה על כמה קוביות נכנסות, כלומר נפח בסמ״ק.' }
      ],
      hints: ['חשב קודם כמה קוביות יש בשכבה אחת.', 'בשכבה יש ' + m('5 · 3') + ' קוביות, ויש ' + m('4') + ' שכבות.', 'חשב ' + m('15 · 4') + '.']
    },
    {
      mode: 'scene', tA: 'הקובייה', sub: 'כוון את הצלע כך שנפח הקובייה יהיה ' + m('64') + ' סמ״ק. גרירת הידית, כפתורי + ו־−, או מקלדת: Tab לידית וחיצים.',
      tip: 'בקובייה כל שלוש המידות שוות. בכל שכבה יש צלע כפול צלע קוביות, ומספר השכבות שווה לצלע.',
      aspect: [402, 300], alt: 'קובייה בנויה מקוביות יחידה עם ידית על הפאה העליונה לשינוי הצלע',
      cue: 'כוון את הצלע לנפח 64', cueDone: 'צלע ארבע ונפח שישים וארבע. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'שנה את הצלע בכפתורי + ו־− או בחיצים, ובדוק את הנפח.' }, setup: cubeScene
    },
    {
      mode: 'quiz', tA: 'נפח קובייה', sub: 'אורך המקצוע של קובייה הוא ' + m('5') + ' ס״מ. מה נפחה?',
      tip: 'בקובייה כופלים את הצלע בעצמה שלוש פעמים.', btn: 'המשך ←',
      win: 'נכון. חמש שכבות של עשרים וחמש קוביות.', wrongSay: 'בדוק כמה פעמים כפלת את הצלע בעצמה.',
      opts: [
        { t: m('125') + ' סמ״ק', c: true, f: 'נכון: ' + m('5 · 5 · 5 = 125') + '.' },
        { t: m('25') + ' סמ״ק', f: m('5 · 5 = 25') + ' הוא שטח פאה אחת. בקובייה יש שלוש מידות שוות, לכן ' + m('a · a · a') + '.' },
        { t: m('15') + ' סמ״ק', f: 'כפלת את הצלע ב־' + m('3') + ': ' + m('5 · 3 = 15') + '. הצלע לא מוכפלת במספר המידות; מכפילים אותה בעצמה שלוש פעמים.' },
        { t: m('30') + ' סמ״ק', f: 'כפלת את הצלע במספר הפאות: ' + m('5 · 6 = 30') + '. הצלע לא מוכפלת במספר הפאות.' }
      ],
      hints: ['בקובייה אורך, רוחב וגובה שווים.', 'חשב קודם ' + m('5 · 5') + ' לשכבה אחת.', 'כפול ' + m('25') + ' ב־' + m('5') + '.']
    },
    {
      mode: 'scene', tA: 'המידה החסרה', sub: 'נפח התיבה ' + m('96') + ', אורכה ' + m('8') + ' ורוחבה ' + m('4') + '. בחר כמה שכבות של ' + m('32') + ' קוביות צריך. גרירת המכסה, כפתורי + ו־−, או מקלדת: Tab למכסה וחיצים.',
      tip: 'שכבה אחת היא ' + m('8 · 4 = 32') + ' קוביות. שאל כמה שכבות כאלה נכנסות ב־' + m('96') + '.',
      aspect: [402, 300], alt: 'תיבה באורך שמונה וברוחב ארבע, ובה שכבות של שלושים ושתיים קוביות; מכסה התיבה הוא ידית גובה',
      cue: 'בחר גובה שנותן נפח 96', cueDone: 'שלוש שכבות נותנות שלושה כפול שלושים ושתיים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'ctl', text: 'הוסף שכבות בכפתור + או בחץ, עד שהנפח מגיע ל־96.' }, setup: missingScene
    },
    {
      mode: 'quiz', tA: 'מוצאים את הגובה', sub: 'נפח תיבה ' + m('96') + ' סמ״ק, אורכה ' + m('8') + ' ורוחבה ' + m('4') + ' ס״מ. מה גובהה?',
      tip: 'חלק את הנפח במכפלת שתי המידות הידועות.', btn: 'המשך ←',
      win: 'נכון. חילקת את הנפח בשטח שכבה אחת.', wrongSay: 'הפוך את הכפל: הנפח חלקי מספר הקוביות בשכבה.',
      opts: [
        { t: m('3') + ' ס״מ', c: true, f: 'נכון: ' + m('8 · 4 = 32') + ', ואז ' + m('96 ÷ 32 = 3') + '. בדיקה: ' + m('32 · 3 = 96') + '.' },
        { t: m('12') + ' ס״מ', f: 'חילקת רק במידה אחת: ' + m('96 ÷ 8 = 12') + '. המידה החסרה מתקבלת בחילוק במכפלת שתי המידות הידועות.' },
        { t: m('24') + ' ס״מ', f: 'חילקת רק ברוחב: ' + m('96 ÷ 4 = 24') + '. צריך לחלק במכפלת האורך והרוחב יחד.' },
        { t: m('84') + ' ס״מ', f: 'חיסרת: ' + m('96 − 8 − 4 = 84') + '. המידה החסרה מתקבלת בחילוק של הנפח במכפלת המידות הידועות.' }
      ],
      hints: ['כמה קוביות יש בשכבה אחת?', 'בשכבה ' + m('8 · 4') + ' קוביות.', 'חשב ' + m('96 ÷ 32') + '.']
    },
    {
      mode: 'quiz', tA: 'צלע הקובייה', sub: 'נפח קובייה הוא ' + m('64') + ' סמ״ק. מה אורך מקצועה?',
      tip: 'חפש מספר שכשמכפילים אותו בעצמו שלוש פעמים מקבלים שישים וארבע.', btn: 'לסיכום ←',
      win: 'נכון. ארבע כפול ארבע כפול ארבע.', wrongSay: 'בדוק את המועמד: כפול אותו בעצמו שלוש פעמים.',
      opts: [
        { t: m('4') + ' ס״מ', c: true, f: 'נכון: ' + m('4 · 4 · 4 = 64') + '.' },
        { t: m('8') + ' ס״מ', f: m('8 · 8 · 8 = 512') + ', לא ' + m('64') + '. המספר ' + m('8') + ' הוא רק ' + m('64 ÷ 8') + '.' },
        { t: m('16') + ' ס״מ', f: m('16') + ' הוא ' + m('64 ÷ 4') + ', אבל ' + m('16 · 16 · 16') + ' גדול בהרבה מ־' + m('64') + '. מקצוע מוכפל בעצמו שלוש פעמים.' },
        { t: m('21') + ' ס״מ', f: 'ניסית לחלק ב־' + m('3') + ', אבל ' + m('64 ÷ 3') + ' אינו מספר שלם. מחפשים מספר שמוכפל בעצמו שלוש פעמים.' }
      ],
      hints: ['נסה מספרים קטנים בזה אחר זה.', 'בדוק ' + m('3 · 3 · 3') + ' ואחר כך מספר גדול ממנו.', 'נסה ' + m('4 · 4 · 4') + '.']
    },
    {
      mode: 'finish', tA: 'סיימת לבנות תיבות', sub: 'נפח הוא שכבות של קוביות יחידה.',
      tip: 'כל הכבוד. עכשיו אתה יודע לספור קוביות בתיבה ובקובייה ולמצוא מידה חסרה.', cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'כופלים אורך, רוחב וגובה; ומחלקים כדי למצוא מידה חסרה.',
      setup: function (ctx) { ctx.draw('<style>#finalEq{white-space:pre-line;font-family:Heebo,sans-serif;font-size:18px;line-height:1.7}#finalEq .math{font-family:Secular One,sans-serif}</style>'); },
      formula: 'תיבה: ' + m('V = a · b · c') + '\nקובייה: ' + m('V = a · a · a') + '\nבתיבה 6 פאות, 12 מקצועות ו־8 קודקודים; בקובייה כל המקצועות שווים.\nמידה חסרה = נפח ÷ מכפלת שתי המידות האחרות.'
    }
  ];

  window.NoamGame.boot({
    slug: 'tevah-vekuviya-kz', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'מקצועות התיבה', math: '3 · 4 = 12' },
      { step: 4, name: 'נפח תיבה', math: 'V = a · b · c' },
      { step: 6, name: 'נפח קובייה', math: 'V = a · a · a' },
      { step: 8, name: 'מציאת מידה חסרה', math: 'h = V ÷ (a · b)' },
      { step: 9, name: 'צלע קובייה מנפח', math: '4 · 4 · 4 = 64' }
    ]
  });
}());
