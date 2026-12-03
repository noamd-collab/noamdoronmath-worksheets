/** כיתה ז׳, נושא 16: משולש שווה־צלעות — זוויות של 60°, מעוין, משושה והיקף של צורה מורכבת. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402, H = 330, GOOD = '#166534', GOLD = '#b45309', AMBER = '#ffedd5';

  function attrs(node, values) {
    Object.keys(values).forEach(function (key) { node.setAttribute(key, String(values[key])); });
  }
  function txt(id, x, y, value, size, colour, vis) {
    return '<text id="' + id + '" x="' + x + '" y="' + y + '" text-anchor="middle" direction="ltr" font-family="Secular One,sans-serif" font-size="'
      + (size || 17) + '" fill="' + (colour || PAL.ink) + '"' + (vis ? ' visibility="hidden"' : '') + '>' + value + '</text>';
  }
  function handle(id, name, lo, hi, val) {
    return '<g id="' + id + '" class="eqH" tabindex="0" role="slider" aria-label="' + name + '" aria-valuemin="' + lo + '" aria-valuemax="' + hi
      + '" aria-valuenow="' + val + '" style="cursor:grab"><circle r="40" fill="transparent" style="pointer-events:all"/>'
      + '<circle class="eqD" r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function css() {
    return '<style>.eqH:focus-visible{outline:none}.eqH:focus-visible .eqD{stroke:#b45309;stroke-width:7}'
      + '#sceneRow button:focus-visible,#sceneExtra button:focus-visible{outline:3px solid #b45309;outline-offset:3px}'
      + '#sceneExtra button[aria-pressed=true]{background:#e9f9ef;border-color:#1d7a46}</style>';
  }
  function big(b) { b.style.minWidth = '44px'; b.style.minHeight = '48px'; b.style.whiteSpace = 'normal'; return b; }
  function keys(node, step, act) {
    node.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); step(d); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); }
    });
  }
  function win(ctx, text, say) {
    ctx.note(text, 'good'); ctx.sfx('correct'); ctx.burst(12); ctx.solved();
    ctx.say(say, { mood: 'happy' });
  }
  function bad(ctx, text) { ctx.sfx('error'); ctx.note(text); }
  function tick(a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * 7, ny = dx / l * 7;
    var x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
    return '<line x1="' + (x - nx) + '" y1="' + (y - ny) + '" x2="' + (x + nx) + '" y2="' + (y + ny) + '" stroke="' + GOLD + '" stroke-width="3"/>';
  }
  function info(ctx, text) {
    return ctx.extra('<div style="padding:8px;text-align:center;line-height:1.7;font-size:14px">' + text
      + '<div data-live role="status" aria-live="polite"></div></div>');
  }

  function angles(ctx) {
    var V = [[201, 56], [121, 194.6], [281, 194.6]], N = ['A', 'B', 'C'], seen = [false, false, false], cur = 0, node, box;
    var h = css() + '<polygon points="' + V.map(function (p) { return p.join(','); }).join(' ') + '" fill="' + PAL.soft
      + '" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + tick(V[0], V[1]) + tick(V[1], V[2]) + tick(V[2], V[0]);
    V.forEach(function (p, i) {
      h += txt('nm' + i, p[0] + (p[0] - 201) * 0.2, p[1] + (p[1] - 148.3) * 0.2 + 6, N[i], 18)
        + txt('ang' + i, p[0] + (201 - p[0]) * 0.36, p[1] + (148.3 - p[1]) * 0.36 + 6, '?', 17, GOLD);
    });
    ctx.draw(h + handle('probe', 'גשש הזוויות; חיצים מחליפים קודקוד, Enter או רווח חושפים', 1, 3, 1));
    node = ctx.el('probe');
    box = info(ctx, 'גוררים את הגשש, לוחצים על הכפתורים או משתמשים בחיצים ובמקש Enter.');
    function render1() {
      attrs(node, { transform: 'translate(' + V[cur][0] + ' ' + V[cur][1] + ')', 'aria-valuenow': cur + 1,
        'aria-valuetext': 'קודקוד ' + N[cur] + (seen[cur] ? ', נחשף' : ', עוד לא נחשף') });
    }
    function reveal1(i) {
      cur = i; seen[i] = true; ctx.el('ang' + i).textContent = '60°'; ctx.sfx('tick'); render1();
      var n = seen.filter(Boolean).length;
      var say = 'זווית ' + N[i] + ' היא 60°. נחשפו ' + n + ' מתוך 3.';
      box.querySelector('[data-live]').textContent = say;
      ctx.caption(m('180° ÷ 3 = 60°'));
      if (n === 3) win(ctx, 'שלוש זוויות שוות שסכומן ' + m('180°') + ': כל אחת ' + m('180° ÷ 3 = 60°') + '.', 'שלוש זוויות שוות, לכן מחלקים ב־3.');
      else ctx.note(m('∠' + N[i] + ' = 60°') + ' כי ' + m('180° ÷ 3 = 60°') + '. נחשפו ' + n + ' מתוך 3.');
    }
    keys(node, function (d) { cur = (cur + d + 3) % 3; render1(); }, function () { reveal1(cur); });
    ctx.drag(node, {
      move: function (x, y) {
        var b = 0, d = 1e9;
        V.forEach(function (p, i) { var q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; b = i; } });
        cur = b; render1();
      },
      end: function () { reveal1(cur); }
    });
    N.forEach(function (n, i) { big(ctx.button('חקור את הזווית ב־' + n, function () { reveal1(i); }, { id: 'probe' + i })); });
    render1();
    ctx.caption(m('180° ÷ 3 = ?'));
  }

  function rhombus(ctx) {
    var L = [156, 120], R = [246, 120], T = [201, 42.1], p = 0, snapped = false, finished = false, node, box;
    var on = [false, false, false, false, false];
    var names = ['שמאלית עליונה', 'ימנית עליונה', 'שמאלית תחתונה', 'ימנית תחתונה', 'משותפת'];
    var h = css() + '<polygon id="t1" points="' + T + ' ' + L + ' ' + R + '" fill="' + PAL.soft + '"/>'
      + '<polygon id="t2" fill="' + AMBER + '"/>';
    [0, 1, 2, 3, 4].forEach(function (i) { h += '<line id="e' + i + '" stroke="transparent" stroke-width="7" stroke-linecap="round"/>'; });
    h += '<line id="sh" x1="156" y1="120" x2="246" y2="120" stroke="' + GOLD + '" stroke-width="3" stroke-dasharray="6 4" visibility="hidden"/>'
      + '<polyline points="' + T + ' ' + L + ' ' + R + ' ' + T + '" fill="none" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<polygon id="o2" fill="none" stroke="' + PAL.ink + '" stroke-width="3" stroke-linejoin="round"/>'
      + txt('g0', 201, 28, '60°', 16, GOLD, 1) + txt('g1', 276, 124, '120°', 16, GOLD, 1)
      + txt('g2', 201, 216, '60°', 16, GOLD, 1) + txt('g3', 126, 124, '120°', 16, GOLD, 1)
      + txt('len', 160, 76, '5', 16) + txt('len2', 242, 76, '5', 16);
    ctx.draw(h + handle('mover', 'המשולש השני; חיצים מקרבים ומרחיקים, Enter מצמיד', 0, 4, 0));
    node = ctx.el('mover');
    var btns = names.map(function (n, i) {
      return '<button type="button" id="tg' + i + '" aria-pressed="false" disabled style="min-height:44px;min-width:44px;padding:6px 10px;border:2px solid '
        + PAL.line + ';border-radius:12px;background:#fff;font:inherit;cursor:pointer"></button>';
    }).join('');
    box = ctx.extra('<div style="padding:8px;text-align:center;line-height:1.7;font-size:14px">אחרי ההצמדה מסמנים בכפתורים אילו צלעות נספרות בהיקף.'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">' + btns + '</div><div data-live role="status" aria-live="polite"></div></div>');
    function render2() {
      var gap = (4 - p) * 18, y2 = 120 + gap, B = [201, 197.9 + gap];
      attrs(ctx.el('t2'), { points: L[0] + ',' + y2 + ' ' + R[0] + ',' + y2 + ' ' + B });
      attrs(ctx.el('o2'), { points: L[0] + ',' + y2 + ' ' + R[0] + ',' + y2 + ' ' + B });
      var E = [[T, L], [T, R], [[L[0], y2], B], [[R[0], y2], B], [L, R]];
      E.forEach(function (e, i) {
        attrs(ctx.el('e' + i), { x1: e[0][0], y1: e[0][1], x2: e[1][0], y2: e[1][1], stroke: on[i] ? GOOD : 'transparent' });
      });
      ctx.el('sh').setAttribute('visibility', snapped ? 'visible' : 'hidden');
      ['g0', 'g1', 'g2', 'g3'].forEach(function (id) { ctx.el(id).setAttribute('visibility', snapped ? 'visible' : 'hidden'); });
      attrs(node, { transform: 'translate(201 ' + (146 + gap) + ')', 'aria-valuenow': p,
        'aria-valuetext': snapped ? 'מוצמד לצלע המשותפת' : 'רחוק ' + (4 - p) + ' צעדים מההצמדה' });
      names.forEach(function (n, i) {
        var b = box.querySelector('#tg' + i);
        b.disabled = !snapped; b.setAttribute('aria-pressed', String(on[i]));
        b.textContent = 'צלע ' + (i + 1) + ' (' + n + '): ' + (on[i] ? 'בהיקף' : 'לא בהיקף');
      });
    }
    function setP(v) {
      if (finished) return;
      var was = snapped;
      p = Math.max(0, Math.min(4, Math.round(v))); snapped = p === 4; render2();
      if (snapped && !was) {
        ctx.sfx('click'); ctx.caption(m('60° + 60° = 120°'));
        ctx.note('נוצר מעוין: זוויות ' + m('60°, 120°, 60°, 120°') + '. הצלע המשותפת, המקווקוות, בתוך הצורה. סמן את הצלעות שבהיקף.');
        box.querySelector('[data-live]').textContent = 'הצמדה הושלמה';
      }
    }
    function check2() {
      if (finished) return;
      if (!snapped) { bad(ctx, 'קודם מצמידים את המשולש השני לצלע המשותפת.'); return; }
      if (on[4]) { bad(ctx, 'הצלע המשותפת נמצאת בתוך הצורה, והיא אינה חלק מההיקף. ספור רק את הצלעות בקצה הצורה.'); return; }
      if (!(on[0] && on[1] && on[2] && on[3])) { bad(ctx, 'כל ארבע הצלעות בקצה הצורה נספרות בהיקף. חסרה צלע.'); return; }
      finished = true; ctx.caption(m('4 · 5 = 20'));
      win(ctx, 'ארבע צלעות חיצוניות: ' + m('4 · 5 = 20') + ' ס״מ. הצלע המשותפת נשארת בפנים.', 'סופרים רק את הקו החיצוני.');
    }
    names.forEach(function (n, i) {
      box.querySelector('#tg' + i).addEventListener('click', function () {
        if (finished || !snapped) return; on[i] = !on[i]; render2(); ctx.sfx('tick');
        box.querySelector('[data-live]').textContent = 'צלע ' + (i + 1) + (on[i] ? ' נספרת בהיקף' : ' אינה נספרת בהיקף');
      });
    });
    keys(node, function (d) { setP(p + d); }, function () { setP(4); });
    ctx.drag(node, { move: function (x, y) { setP(4 - (y - 146) / 18); }, end: function () { if (p >= 3) setP(4); } });
    big(ctx.button('הצמד', function () { setP(4); }, { id: 'snap' }));
    big(ctx.button('הפרד', function () { setP(0); }, { id: 'split', ghost: true }));
    big(ctx.button('בדוק היקף', check2, { id: 'check2' }));
    render2();
    ctx.caption(m('s = 5'));
  }

  function hexagon(ctx) {
    var R = 88, cx = 201, cy = 170, placed = [0, 0, 0, 0, 0, 0], seq = [], cur = 0, full = false, asked = false, solvedHex = false, node, box;
    function vx(k) { return [cx + R * Math.cos(k * Math.PI / 3), cy - R * Math.sin(k * Math.PI / 3)]; }
    var h = css();
    for (var k = 0; k < 6; k++) {
      var a = vx(k), b = vx(k + 1), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      h += '<polygon id="sl' + k + '" points="' + cx + ',' + cy + ' ' + a + ' ' + b + '" fill="transparent" stroke="' + PAL.line + '" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>'
        + txt('lb' + k, mx + (mx - cx) * 0.22, my + (my - cy) * 0.22 + 6, '3', 17, GOLD, 1);
    }
    h += '<polygon id="hexOut" points="' + [0, 1, 2, 3, 4, 5].map(function (j) { return vx(j); }).join(' ') + '" fill="none" stroke="' + GOOD + '" stroke-width="5" stroke-linejoin="round" visibility="hidden"/>';
    ctx.draw(h + handle('slot', 'החריץ הבא; חיצים מחליפים חריץ, Enter או רווח מציבים משולש', 1, 6, 1));
    node = ctx.el('slot');
    box = info(ctx, 'גוררים את המשולש לחריץ, או משתמשים בכפתורים, בחיצים וב־Enter.');
    function render3() {
      for (var j = 0; j < 6; j++) {
        attrs(ctx.el('sl' + j), { fill: placed[j] ? PAL.soft : 'transparent', stroke: placed[j] ? PAL.ink : PAL.line, 'stroke-dasharray': placed[j] ? '0' : '5 4' });
        ctx.el('lb' + j).setAttribute('visibility', full ? 'visible' : 'hidden');
      }
      ctx.el('hexOut').setAttribute('visibility', full ? 'visible' : 'hidden');
      var ang = (cur * 60 + 30) * Math.PI / 180;
      attrs(node, { transform: 'translate(' + (cx + 0.6 * R * Math.cos(ang)) + ' ' + (cy - 0.6 * R * Math.sin(ang)) + ')', 'aria-valuenow': cur + 1,
        'aria-valuetext': 'חריץ ' + (cur + 1) + (placed[cur] ? ', תפוס' : ', פנוי') });
      var n = seq.length;
      ctx.caption(n ? m(n + ' · 60° = ' + (60 * n) + '°') : 'עוד לא הוצב אף משולש');
      box.querySelector('[data-live]').textContent = 'הוצבו ' + n + ' משולשים מתוך 6';
    }
    function place(j) {
      if (solvedHex) return;
      if (placed[j]) { bad(ctx, 'החריץ הזה תפוס. בחר חריץ פנוי.'); return; }
      placed[j] = 1; seq.push(j); cur = j; ctx.sfx('click'); full = seq.length === 6; render3();
      if (!full) { ctx.note('המונה מראה ' + m((60 * seq.length) + '°') + '. כל משולש מוסיף ' + m('60°') + '.'); return; }
      ctx.note('שש זוויות של ' + m('60°') + ' נסגרות: ' + m('6 · 60° = 360°') + '. נוצר משושה. אם הצלע 3 ס״מ, מה ההיקף?');
      if (asked) return;
      asked = true;
      [['9', 'זה היקף משולש אחד, ולא של הצורה כולה.'], ['18', ''], ['54', 'זה סכום ההיקפים של כל המשולשים. הוא סופר כל צלע פנימית פעמיים.']].forEach(function (o) {
        big(ctx.button('ההיקף: ' + o[0] + ' ס״מ', function () {
          if (!full || solvedHex) return;
          if (o[1]) { bad(ctx, o[1]); return; }
          solvedHex = true;
          win(ctx, 'שש צלעות חיצוניות: ' + m('6 · 3 = 18') + ' ס״מ. כל הצלעות הפנימיות נשארות בפנים.', 'משושה: שש צלעות חיצוניות שוות.');
        }, { id: 'ans' + o[0] }));
      });
    }
    function firstFree() { for (var j = 0; j < 6; j++) { if (!placed[(cur + j) % 6]) return (cur + j) % 6; } return -1; }
    keys(node, function (d) { cur = (cur + d + 6) % 6; render3(); }, function () { place(cur); });
    ctx.drag(node, {
      move: function (x, y) {
        var ang = Math.atan2(cy - y, x - cx) * 180 / Math.PI;
        cur = Math.floor(((ang + 360) % 360) / 60); render3();
      },
      end: function () { place(cur); }
    });
    big(ctx.button('הוסף משולש', function () { var j = firstFree(); if (j < 0) bad(ctx, 'כל החריצים תפוסים.'); else place(j); }, { id: 'addTri' }));
    big(ctx.button('הסר משולש', function () {
      if (solvedHex) return;
      var j = seq.pop();
      if (j === undefined) return;
      placed[j] = 0; cur = j; full = false; render3(); ctx.sfx('tick');
    }, { id: 'delTri', ghost: true }));
    render3();
  }

  var steps = [
    {
      mode: 'intro', tA: 'משולש שווה־צלעות: מצרפים וסופרים',
      sub: 'בכל שלב אפשר לגרור, ללחוץ על כפתורים או להשתמש במקלדת.',
      tip: 'שלום, אני אליהו. במשולש שווה־צלעות כל זווית היא 60°. נצרף משולשים ונספור היקף.',
      emoji: '🔺', eq: m('180° ÷ 3 = 60°'),
      note: 'שלוש צלעות שוות, שלוש זוויות שוות וסכומן 180°. בצורה מורכבת סופרים בהיקף רק צלעות חיצוניות.',
      cue: 'נחקור זוויות, מעוין ומשושה', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'שלוש זוויות של 60°',
      sub: 'גרור את הגשש לקודקוד ושחרר, לחץ על כפתור A, B או C, או השתמש בחיצים וב־Enter.',
      tip: 'חשוף את שלושת הקודקודים. הסימנים על הצלעות מראים ששלושתן שוות.',
      aspect: [W, H], alt: 'משולש שווה־צלעות ABC עם סימוני שוויון על שלוש הצלעות וסימני שאלה בשלוש הזוויות.',
      cue: 'חשוף את שלוש הזוויות', cueDone: 'כל זווית היא 60°. אפשר להמשיך ←', btn: 'המשך ←', setup: angles
    },
    {
      mode: 'quiz', tA: 'מוצאים x',
      sub: 'במשולש שווה־צלעות ' + m('∠A = (3x + 15)°') + '. מהו x?',
      tip: 'כל זווית במשולש שווה־צלעות היא 60°. השווה את הביטוי ל־60.',
      btn: 'המשך ←', win: 'נכון. זווית אחת היא 60°, לכן פותרים 3x + 15 = 60.',
      wrongSay: 'זווית אחת במשולש שווה־צלעות שווה ל־60°, לא ל־180°.',
      opts: [
        { t: m('x = 15'), c: true, f: 'נכון: ' + m('3x + 15 = 60') + ', ' + m('3x = 45') + ', ' + m('x = 15') + '.' },
        { t: m('x = 55'), f: 'השוויתם ל־180: ' + m('3x + 15 = 180') + ' נותן ' + m('x = 55') + '. אבל זו זווית אחת, ולכן 60°.' },
        { t: m('x = 20'), f: 'שכחת לחסר 15 לפני החילוק: ' + m('3 · 20 + 15 = 75') + ', לא 60.' },
        { t: m('x = 25'), f: m('3 · 25 + 15 = 90') + '. זו לא זווית של משולש שווה־צלעות.' }
      ],
      hints: ['שלוש זוויות שוות שסכומן 180°. כמה מעלות בזווית אחת?', 'פתור ' + m('3x + 15 = 60') + '.']
    },
    {
      mode: 'scene', tA: 'שני משולשים למעוין',
      sub: 'גרור את המשולש התחתון, לחץ על "הצמד", או לחץ חיצים ו־Enter. אחר כך סמן את הצלעות שבהיקף וגם בדוק בכפתור.',
      tip: 'שני משולשים שווי־צלעות בצלע 5 ס״מ. הצמד אותם, ואז ספור רק את הצלעות החיצוניות.',
      aspect: [W, H], alt: 'משולש שווה־צלעות עליון ומשולש הפוך תחתון בצלע 5. כשהם מוצמדים לצלע משותפת מקווקוות נוצר מעוין.',
      cue: 'הצמד וסמן ארבע צלעות חיצוניות', cueDone: 'מעוין: ארבע צלעות, היקף 20. אפשר להמשיך ←', btn: 'המשך ←', setup: rhombus
    },
    {
      mode: 'quiz', tA: 'היקף המעוין',
      sub: 'שני משולשים שווי־צלעות בצלע ' + m('7') + ' ס״מ מוצמדים לאורך צלע. מהו היקף המעוין?',
      tip: 'ספור רק צלעות בקצה הצורה. הצלע המשותפת בפנים.',
      btn: 'המשך ←', win: 'נכון. ארבע צלעות חיצוניות של 7 ס״מ.',
      wrongSay: 'ההיקף הוא הקו החיצוני בלבד.',
      opts: [
        { t: m('28') + ' ס״מ', c: true, f: 'נכון: ' + m('4 · 7 = 28') + '. הצלע המשותפת בפנים.' },
        { t: m('35') + ' ס״מ', f: 'ספרת 5 צלעות, כולל הצלע המשותפת. היא בתוך הצורה, ולא בהיקף.' },
        { t: m('42') + ' ס״מ', f: m('42 = 6 · 7') + ' הוא סכום ההיקפים של שני המשולשים, וסופר את המשותפת פעמיים.' },
        { t: m('14') + ' ס״מ', f: 'זו רק צלע אחת כפול שתיים. במעוין ארבע צלעות חיצוניות.' }
      ],
      hints: ['כמה צלעות יש לשני משולשים יחד, וכמה מהן פנימיות?', 'ארבע צלעות חיצוניות: ' + m('4 · 7') + '.']
    },
    {
      mode: 'quiz', tA: 'הזווית הגדולה במעוין',
      sub: 'שני משולשים שווי־צלעות מוצמדים ויוצרים מעוין. מהי הזווית הגדולה במעוין?',
      tip: 'בקודקוד שבו נפגשים שני משולשים הזוויות מצטרפות.',
      btn: 'המשך ←', win: 'נכון. בשני קודקודים נפגשים שני משולשים: 60° + 60°.',
      wrongSay: 'בדוק כמה משולשים נפגשים בקודקוד.',
      opts: [
        { t: m('120°'), c: true, f: 'נכון: ' + m('60° + 60° = 120°') + '. בשני הקודקודים האחרים נשארת זווית של 60°.' },
        { t: m('60°'), f: 'זו זווית של משולש אחד. בקודקוד שבו נפגשים שני משולשים הזוויות מצטרפות.' },
        { t: m('90°'), f: 'המעוין אינו ריבוע. הזוויות נקבעות לפי זוויות המשולשים, 60°.' },
        { t: m('180°'), f: '180° היא זווית שטוחה, כמו סכום זוויות משולש. כאן מחברים רק שתי זוויות של 60°.' }
      ],
      hints: ['כמה משולשים נפגשים בקודקוד הרחב?', 'חבר ' + m('60° + 60°') + '.']
    },
    {
      mode: 'scene', tA: 'שישה משולשים סביב נקודה',
      sub: 'גרור את המשולש לחריץ, לחץ על "הוסף משולש", או בחר חריץ בחיצים והצב ב־Enter. אחר כך ענה על שאלת ההיקף.',
      tip: 'כל משולש מוסיף 60°. שישה משולשים נסגרים למשושה.',
      aspect: [W, H], alt: 'נקודה מרכזית ושישה חריצים. בכל חריץ אפשר להציב משולש שווה־צלעות. אחרי שישה משולשים נוצר משושה בצלע 3.',
      cue: 'מלא את כל החריצים וחשב היקף', cueDone: 'משושה: ההיקף 18. אפשר להמשיך ←', btn: 'המשך ←', setup: hexagon
    },
    {
      mode: 'quiz', tA: 'היקף המשושה',
      sub: 'שישה משולשים שווי־צלעות בצלע ' + m('3') + ' ס״מ מסודרים סביב נקודה ויוצרים משושה. מהו ההיקף?',
      tip: 'לשש הצלעות החיצוניות יש אותו אורך.',
      btn: 'המשך ←', win: 'נכון. שש צלעות חיצוניות של 3 ס״מ.',
      wrongSay: 'ספור רק את הצלעות החיצוניות.',
      opts: [
        { t: m('18') + ' ס״מ', c: true, f: 'נכון: ' + m('6 · 3 = 18') + '.' },
        { t: m('54') + ' ס״מ', f: m('54 = 6 · 9') + ' הוא סכום ההיקפים של כל המשולשים, וכולל את הצלעות הפנימיות.' },
        { t: m('9') + ' ס״מ', f: 'זה היקף משולש אחד.' },
        { t: m('12') + ' ס״מ', f: 'ספרת ארבע צלעות. למשושה שש צלעות חיצוניות.' }
      ],
      hints: ['כמה צלעות חיצוניות יש במשושה?', 'חשב ' + m('6 · 3') + '.']
    },
    {
      mode: 'quiz', tA: 'היקף הטרפז',
      sub: 'שלושה משולשים שווי־צלעות בצלע ' + m('6') + ' ס״מ מצורפים בשורה, אחד הפוך בין שניים. מהו היקף הטרפז?',
      tip: 'הבסיס התחתון מורכב משתי צלעות. הבסיס העליון מצלע אחת, ועוד שתי שוקיים.',
      btn: 'המשך ←', win: 'נכון. חמש צלעות חיצוניות של 6 ס״מ.',
      wrongSay: 'ספור רק את הצלעות החיצוניות, ובסיס תחתון הוא שתי צלעות.',
      opts: [
        { t: m('30') + ' ס״מ', c: true, f: 'נכון: ' + m('12 + 6 + 6 + 6 = 30') + '. חמש צלעות חיצוניות.' },
        { t: m('24') + ' ס״מ', f: 'שכחת שהבסיס התחתון הוא שתי צלעות, 12 ולא 6.' },
        { t: m('36') + ' ס״מ', f: 'ספרת שש צלעות של 6. בטרפז יש רק חמש צלעות חיצוניות: ' + m('5 · 6 = 30') + '.' },
        { t: m('18') + ' ס״מ', f: 'זה היקף משולש אחד. הטרפז מורכב משלושה משולשים.' }
      ],
      hints: ['כמה צלעות של 6 ס״מ נמצאות בקצה הצורה?', 'בסיס תחתון ' + m('6 + 6') + ', עליון ' + m('6') + ', ועוד שתי שוקיים.']
    },
    {
      mode: 'quiz', tA: 'שווה־שוקיים עם זווית 60°',
      sub: 'במשולש שווה־שוקיים זווית הראש ' + m('60°') + ' והשוקיים ' + m('8') + ' ס״מ. מה אורך הבסיס?',
      tip: 'חשב את זוויות הבסיס. מה מתקבל?',
      btn: 'לסיכום ←', win: 'נכון. כל הזוויות 60°, לכן המשולש שווה־צלעות.',
      wrongSay: 'שתי צלעות שוות לא מספיקות, אבל כאן יש גם זווית של 60°.',
      opts: [
        { t: m('8') + ' ס״מ', c: true, f: 'נכון: זוויות הבסיס ' + m('(180° − 60°) ÷ 2 = 60°') + ', אז כל הזוויות 60° והמשולש שווה־צלעות.' },
        { t: m('4') + ' ס״מ', f: 'זה חצי מהשוק. אין סיבה שהבסיס יהיה קצר כשכל הזוויות שוות.' },
        { t: m('16') + ' ס״מ', f: 'בבסיס 16 הצלעות 8, 8, 16 לא סוגרות משולש. וכל הזוויות כאן 60°, אז הבסיס שווה לשוק.' },
        { t: m('60') + ' ס״מ', f: '60 הוא מספר המעלות, לא אורך.' }
      ],
      hints: ['סכום הזוויות הוא 180°. כמה נשאר לשתי זוויות הבסיס?', 'זוויות הבסיס שוות זו לזו. אם כל הזוויות 60°, מה סוג המשולש?']
    },
    {
      mode: 'finish', tA: 'צלעות שוות וזוויות של 60°',
      sub: 'גילית זוויות, מעוין, משושה והיקף של צורה מורכבת.',
      tip: 'כל הכבוד! בהיקף של צורה מורכבת סופרים רק צלעות חיצוניות.',
      cue: 'אפשר לתרגל שוב או לחזור לדף הנושא', btn: 'שחק שוב ↻',
      finalLead: 'במשולש שווה־צלעות כל הצלעות שוות וכל זווית היא 60°. כשמצרפים משולשים, סופרים בהיקף רק את הצלעות החיצוניות.',
      formula: 'מעוין: ' + m('4') + ' צלעות · טרפז: ' + m('5') + ' צלעות · משושה: ' + m('6') + ' צלעות · כל זווית: ' + m('180° ÷ 3 = 60°')
    }
  ];

  window.NoamGame.boot({
    slug: 'equilateral-triangle-grade7', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'זווית במשולש שווה־צלעות', math: '3x + 15 = 60' },
      { step: 4, name: 'היקף מעוין בלי הצלע המשותפת', math: '4 · 7 = 28' },
      { step: 5, name: 'זוויות המעוין משני משולשים', math: '60° + 60° = 120°' },
      { step: 7, name: 'היקף משושה משישה משולשים', math: '6 · 3 = 18' },
      { step: 8, name: 'היקף טרפז משלושה משולשים', math: '12 + 6 + 6 + 6 = 30' },
      { step: 9, name: 'שווה־שוקיים עם זווית 60°', math: '(180° − 60°) ÷ 2 = 60°' }
    ]
  });
}());
