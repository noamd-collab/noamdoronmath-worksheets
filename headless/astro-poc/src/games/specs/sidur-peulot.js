/** סדר פעולות במספרים מכוונים: מה קודם, מי נכנס לחזקה, משמאל לימין, שרשרת חישוב. */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var MUTED = '#475569', WARMDARK = '#92580a';
  var LRI = '\u2066', PDI = '\u2069';
  var MINUS = '\u2212', DOT = ' \u00B7 ', DIV = ' \u00F7 ';
  var OPS = { '+': '+', '-': MINUS, '*': '\u00B7', '/': '\u00F7' };

  function num(v) { return v < 0 ? MINUS + Math.abs(v) : String(v); }
  function par(v) { return v < 0 ? '(' + MINUS + Math.abs(v) + ')' : String(v); }
  function iso(text) { return LRI + text + PDI; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function T(x, y, label, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="'
      + size + '" fill="' + (colour || PAL.ink) + '" text-anchor="middle">' + label + '</text>';
  }
  function H(x, y, label, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + size
      + '" font-weight="700" fill="' + (colour || MUTED) + '" text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  /* A slider handle: 60 by 48 touch area, visible focus ring. */
  function hnd(id) {
    return '<style>#' + id + ':focus-visible .ring{stroke:' + PAL.dark + ';stroke-width:3}</style>'
      + '<g id="' + id + '" tabindex="0" role="slider" aria-label="" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" style="cursor:grab">'
      + '<rect class="ring" x="-30" y="-24" width="60" height="48" rx="12" fill="transparent"/>'
      + '<circle r="11" fill="' + PAL.main + '" stroke="#fff" stroke-width="3"/></g>';
  }
  function place(el, x, y, i, n, txt) {
    el.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    el.setAttribute('aria-valuemax', String(n - 1));
    el.setAttribute('aria-valuenow', String(i));
    el.setAttribute('aria-valuetext', txt);
    el.setAttribute('aria-label', txt + '. הזז בגרירה, בכפתורים או בחיצים ואשר ב־Enter');
  }
  /* Keyboard and drag for a handle that snaps to the points in xs(). */
  function bind(ctx, el, xs, cur, go, ok) {
    el.addEventListener('keydown', function (event) {
      var k = event.key, i = cur(), n = xs().length;
      if (k === 'Enter' || k === ' ') { event.preventDefault(); ok(); return; }
      if (k === 'ArrowLeft' || k === 'ArrowDown') i -= 1;
      else if (k === 'ArrowRight' || k === 'ArrowUp') i += 1;
      else if (k === 'Home') i = 0;
      else if (k === 'End') i = n - 1;
      else return;
      event.preventDefault();
      go(clamp(i, 0, n - 1));
    });
    ctx.drag(el, {
      start: function () { el.focus(); },
      move: function (x) {
        var best = 0, list = xs();
        list.forEach(function (px, i) { if (Math.abs(px - x) < Math.abs(list[best] - x)) best = i; });
        go(best);
      }
    });
  }

  /* ---------- scene 1: which operation first ---------- */
  var EXPR = [
    [-3, '+', 4, '*', -2],
    [10, '-', -2, '*', 5],
    ['(', -2, '+', 5, ')', '*', -4, '-', 6]
  ];
  function isOp(v) { return typeof v === 'string' && !!OPS[v]; }
  function opsOf(t) {
    var r = [];
    t.forEach(function (v, i) { if (isOp(v)) r.push(i); });
    return r;
  }
  function prec(o) { return o === '*' || o === '/' ? 2 : 1; }
  function pick(t) {
    var lo = -1, hi = t.length, a = t.indexOf('('), best = -1;
    if (a >= 0) { lo = a; hi = t.indexOf(')'); }
    opsOf(t).forEach(function (i) {
      if (i > lo && i < hi && (best < 0 || prec(t[i]) > prec(t[best]))) best = i;
    });
    return best;
  }
  function calc(a, o, b) { return o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : a / b; }
  function apply(t, i) {
    var n = t.slice();
    var r = calc(t[i - 1], t[i], t[i + 1]);
    n.splice(i - 1, 3, r);
    if (n[i - 2] === '(' && n[i] === ')') n.splice(i - 2, 3, r);
    return n;
  }
  function pieces(t) {
    return t.map(function (v, i) {
      return typeof v === 'number' ? (i > 0 && t[i - 1] !== '(' ? par(v) : num(v)) : isOp(v) ? OPS[v] : v;
    });
  }
  function show(t) {
    var s = '';
    pieces(t).forEach(function (p, i) { s += (i === 0 || t[i - 1] === '(' || p === ')') ? p : ' ' + p; });
    return s;
  }

  function firstScene(ctx) {
    var ei = 0, t = EXPR[0].slice(), hist = [], sel = 0, done = false, xs = [], ops = [];
    ctx.draw('<g id="board"></g>' + hnd('h1'));
    var hd = ctx.el('h1'), board = ctx.el('board');
    function render() {
      ops = opsOf(t);
      if (sel >= ops.length) sel = 0;
      var y = 40 + 32 * hist.length, html = '', ps = pieces(t);
      hist.forEach(function (h, k) { html += T(201, 40 + 32 * k, iso(h), 20, MUTED); });
      xs = [];
      if (done) html += T(201, y, iso(show(t)), 28, PAL.good);
      else {
        var wd = ps.map(function (p) { return p.length * 13 + 16; });
        var x = 201 - wd.reduce(function (a, b) { return a + b; }, 0) / 2;
        ps.forEach(function (p, i) {
          var cx = x + wd[i] / 2;
          x += wd[i];
          if (isOp(t[i])) xs.push(cx);
          html += T(cx, y, p, 26, isOp(t[i]) && ops[sel] === i ? PAL.main : PAL.ink);
        });
      }
      board.innerHTML = html;
      hd.style.display = done ? 'none' : '';
      if (!done) place(hd, xs[sel], y + 38, sel, ops.length, 'הידית על פעולה ' + (sel + 1) + ' מתוך ' + ops.length + ': ' + OPS[t[ops[sel]]]);
      goB.textContent = done ? (ei < EXPR.length - 1 ? 'ביטוי הבא' : 'סיימת את שלושת הביטויים') : 'חשב כאן';
    }
    function go(i) { sel = clamp(i, 0, ops.length - 1); ctx.sfx('tick'); render(); }
    function choose() {
      if (done) {
        if (ei < EXPR.length - 1) {
          ei += 1; t = EXPR[ei].slice(); hist = []; done = false; sel = 0;
          ctx.note('ביטוי חדש. מצא איזו פעולה מבצעים קודם.');
          render();
        }
        return;
      }
      var i = ops[sel], c = pick(t);
      if (i === c) {
        var piece = show([t[i - 1], t[i], t[i + 1]]) + ' = ' + num(calc(t[i - 1], t[i], t[i + 1]));
        hist.push(show(t));
        t = apply(t, i); sel = 0; done = t.length === 1;
        ctx.sfx('correct');
        ctx.note('נכון. ' + m(piece) + (done ? '. ערך הביטוי: ' + m(num(t[0])) : '. הביטוי התכווץ בשורה חדשה.'), 'good');
        if (done && ei === EXPR.length - 1) { ctx.burst(14); ctx.solved(); }
      } else {
        var why = t.indexOf('(') >= 0 && (i > t.indexOf(')') || i < t.indexOf('('))
          ? 'סוגריים קודמים לכל פעולה אחרת. '
          : prec(t[c]) > prec(t[i]) ? 'כפל וחילוק קודמים לחיבור וחיסור. ' : 'באותה דרגה הולכים משמאל לימין. ';
        sel = 0;
        ctx.sfx('error');
        ctx.note('בדיקה: ' + why + 'כאן קודם מחשבים ' + m(show([t[c - 1], t[c], t[c + 1]])) + '. אם מחשבים קודם ' + m(show([t[i - 1], t[i], t[i + 1]])) + ' מקבלים ביטוי אחר. הידית חזרה להתחלה, נסה שוב.');
      }
      render();
    }
    ctx.button('פעולה קודמת', function () { go(sel - 1); }, { ghost: true });
    ctx.button('פעולה הבאה', function () { go(sel + 1); }, { ghost: true });
    var goB = ctx.button('חשב כאן', choose, { id: 'calcHere', target: 'calcHere' });
    bind(ctx, hd, function () { return xs; }, function () { return sel; }, go, choose);
    ctx.note('הזז את הידית אל הפעולה שמבצעים קודם, ואשר בחשב כאן.');
    render();
  }

  /* ---------- scene 2: who enters the power ---------- */
  function powScene(ctx) {
    var P = [
      [{ e: MINUS + '3²', b: '3', c: MINUS + '(3 · 3)', v: MINUS + '9', n: 'החזקה חלה רק על ' + m('3') + ', ואחר כך המינוס: ' + m(MINUS + '9') + '.' },
        { e: '(' + MINUS + '3)²', b: '(' + MINUS + '3)', c: '(' + MINUS + '3) · (' + MINUS + '3)', v: '9', n: 'הסוגריים אומרים שהחזקה חלה על ' + m(MINUS + '3') + ' כולו: ' + m('9') + '.' }],
      [{ e: '5 ' + MINUS + ' 2²', b: '2', c: '5 ' + MINUS + ' 4', v: '1', n: 'החזקה חלה רק על ' + m('2') + ', ואחר כך מחסרים: ' + m('5 ' + MINUS + ' 4 = 1') + '.' },
        { e: '(5 ' + MINUS + ' 2)²', b: '(5 ' + MINUS + ' 2)', c: '3 · 3', v: '9', n: 'קודם הסוגריים, ' + m('5 ' + MINUS + ' 2 = 3') + ', ואז החזקה חלה על התוצאה: ' + m('9') + '.' }]
    ];
    var p = 0, s = 0, seen = {}, xs = [120, 282], solvedOnce = false;
    ctx.draw('<g id="board"></g><path d="M120 206 H282" stroke="' + PAL.line + '" stroke-width="3" stroke-linecap="round"/>'
      + H(120, 240, 'בלי סוגריים', 12) + H(282, 240, 'עם סוגריים', 12) + hnd('h2'));
    var hd = ctx.el('h2'), board = ctx.el('board');
    function update() {
      var it = P[p][s];
      seen[p + '' + s] = true;
      var count = Object.keys(seen).length;
      board.innerHTML = T(201, 46, iso(it.e), 32, PAL.ink)
        + H(392, 94, 'הבסיס', 14, MUTED, 'start') + T(150, 94, iso(it.b), 22, WARMDARK)
        + H(392, 132, 'החישוב', 14, MUTED, 'start') + T(150, 132, iso(it.c + ' = ' + it.v), 20, PAL.dark)
        + H(392, 170, 'הערך', 14, MUTED, 'start') + T(150, 170, iso(it.v), 26, PAL.good);
      place(hd, xs[s], 206, s, 2, 'זוג ' + (p + 1) + ' מתוך 2, ' + (s ? 'יש סוגריים' : 'אין סוגריים'));
      ctx.caption('נצפו ' + m(String(count)) + ' מתוך ' + m('4') + ' מצבים');
      ctx.note(it.n, 'good');
      if (count === 4 && !solvedOnce) { solvedOnce = true; ctx.sfx('correct'); ctx.burst(14); ctx.solved(); }
    }
    function setS(v) { s = v; ctx.sfx('tick'); update(); }
    ctx.button('החלף סוגריים', function () { setS(1 - s); }, { id: 'togParens', target: 'togParens' });
    ctx.button('זוג אחר', function () { p = 1 - p; ctx.sfx('tick'); update(); }, { ghost: true });
    bind(ctx, hd, function () { return xs; }, function () { return s; }, setS, function () { setS(1 - s); });
    update();
  }

  /* ---------- scene 3: left to right ---------- */
  var ROUNDS = [
    { e: '24' + DIV + '(' + MINUS + '4)' + DOT + '3', ops: ['\u00F7', '\u00B7'], s1: '24' + DIV + '(' + MINUS + '4) = ' + MINUS + '6', s2: MINUS + '6' + DOT + '3 = ' + MINUS + '18',
      r: [MINUS + '6' + DOT + '3 = ' + MINUS + '18', '24' + DIV + '(' + MINUS + '12) = ' + MINUS + '2'], bad: MINUS + '2' },
    { e: '10 ' + MINUS + ' 4 + 3', ops: [MINUS, '+'], s1: '10 ' + MINUS + ' 4 = 6', s2: '6 + 3 = 9',
      r: ['6 + 3 = 9', '10 ' + MINUS + ' 7 = 3'], bad: '3' }
  ];
  function ltrScene(ctx) {
    var ri = 0, sel = 0, solvedOnce = false, xs = [130, 272], bs = [];
    ctx.draw('<g id="board"></g>' + hnd('h3'));
    var hd = ctx.el('h3'), board = ctx.el('board');
    function render() {
      var R = ROUNDS[ri];
      var html = T(201, 38, iso(R.e), 28, PAL.ink) + H(201, 66, 'משמאל לימין ←', 14, MUTED);
      R.ops.forEach(function (o, k) {
        html += '<rect x="' + (xs[k] - 40) + '" y="74" width="80" height="56" rx="12" fill="' + (sel === k ? PAL.soft : '#fff') + '" stroke="'
          + (sel === k ? PAL.main : PAL.line) + '" stroke-width="' + (sel === k ? 3 : 2) + '"/>' + T(xs[k], 112, o, 32, PAL.dark);
        html += H(392, 194 + 28 * k, 'קודם ' + o, 14, sel === k ? PAL.main : MUTED, 'start') + T(150, 194 + 28 * k, iso(R.r[k]), 19, sel === k ? PAL.main : MUTED);
        bs[k].textContent = 'קודם ' + o;
      });
      board.innerHTML = html;
      place(hd, xs[sel], 156, sel, 2, 'בחירה: קודם ' + R.ops[sel]);
    }
    function confirm() {
      var R = ROUNDS[ri];
      if (sel === 0) {
        ctx.sfx('correct');
        ctx.note('נכון. ' + m(R.s1) + ', ואחר כך ' + m(R.s2) + '.' + (ri === 0 ? ' עכשיו ביטוי נוסף.' : ''), 'good');
        if (ri === 0) { ri = 1; sel = 0; } else if (!solvedOnce) { solvedOnce = true; ctx.burst(14); ctx.solved(); }
      } else {
        ctx.sfx('error');
        ctx.note('בדיקה: כפל וחילוק באותה דרגה, וחיבור וחיסור באותה דרגה, הולכים משמאל לימין: קודם ' + m(R.s1) + ', ואחר כך ' + m(R.s2)
          + '. הסדר ההפוך נותן ' + m(R.bad) + ', וזה לא ערך הביטוי. נסה שוב.');
      }
      render();
    }
    function choose(k) { sel = k; render(); confirm(); }
    bs = [ctx.button('', function () { choose(0); }, { id: 'firstA', target: 'firstA' }), ctx.button('', function () { choose(1); })];
    bind(ctx, hd, function () { return xs; }, function () { return sel; }, function (i) { sel = i; ctx.sfx('tick'); render(); }, confirm);
    ctx.note('בחר איזו פעולה מבצעים קודם: בגרירה, בכפתורים או בחיצים ו־Enter.');
    render();
  }

  /* ---------- scene 4: the chain of steps ---------- */
  var CARDS = [
    MINUS + '8 + (' + MINUS + '12) = ' + MINUS + '20',
    '(' + MINUS + '2)² = 4',
    '4 · (' + MINUS + '3) = ' + MINUS + '12'
  ];
  var RIGHT = [1, 2, 0];
  function chainScene(ctx) {
    var order = [0, 1, 2], sel = 1, marks = [false, false, false], solvedOnce = false;
    function sy(k) { return 70 + 50 * k; }
    var html = T(201, 26, iso(MINUS + '8 + (' + MINUS + '2)² · (' + MINUS + '3)'), 20, PAL.ink)
      + '<style>.cd:focus-visible rect{stroke:' + PAL.dark + ';stroke-width:4}</style>';
    for (var k = 0; k < 3; k++) {
      html += H(392, sy(k) + 5, 'צעד ' + (k + 1), 14, MUTED, 'start')
        + '<rect x="40" y="' + (sy(k) - 22) + '" width="280" height="44" rx="12" fill="none" stroke="' + PAL.line + '" stroke-dasharray="5 4"/>';
    }
    for (var c = 0; c < 3; c++) {
      html += '<g id="c' + c + '" class="cd" tabindex="0" role="button" aria-pressed="false" style="cursor:grab"><rect x="40" y="-22" width="280" height="44" rx="12" stroke-width="2"/>'
        + T(180, 7, iso(CARDS[c]), 19, PAL.ink) + '</g>';
    }
    ctx.draw(html);
    var els = [ctx.el('c0'), ctx.el('c1'), ctx.el('c2')];
    function render() {
      els.forEach(function (el, c) {
        var slot = order.indexOf(c);
        el.setAttribute('transform', 'translate(0 ' + sy(slot) + ')');
        var r = el.firstChild;
        r.setAttribute('fill', marks[c] ? '#fde8ec' : sel === c ? PAL.soft : '#fff');
        r.setAttribute('stroke', marks[c] ? '#c2234b' : sel === c ? PAL.main : PAL.line);
        el.setAttribute('aria-pressed', String(sel === c));
        el.setAttribute('aria-label', 'כרטיס ' + CARDS[c] + ', במשבצת ' + (slot + 1) + ' מתוך 3. חצים למעלה ולמטה מזיזים, Enter בוחר');
      });
    }
    function moveTo(c, to) {
      var from = order.indexOf(c);
      if (to === from) return;
      var o = order[to];
      order[to] = c; order[from] = o;
      marks = [false, false, false];
      ctx.sfx('tick');
    }
    function choose(c) { sel = c; render(); }
    function shift(d) { moveTo(sel, clamp(order.indexOf(sel) + d, 0, 2)); render(); els[sel].focus(); }
    function check() {
      marks = [false, false, false];
      var good = true;
      RIGHT.forEach(function (c, k) { if (order[k] !== c) { good = false; marks[order[k]] = true; } });
      if (good) {
        ctx.sfx('correct');
        ctx.note('נכון. קודם חזקה, אחר כך כפל, ולבסוף חיבור: ' + m(MINUS + '20') + '.', 'good');
        if (!solvedOnce) { solvedOnce = true; ctx.burst(14); ctx.solved(); }
      } else {
        ctx.sfx('error');
        if (order.indexOf(1) > order.indexOf(2)) ctx.note('החזקה חלה על ' + m(MINUS + '2') + ' כולו: ' + m('(' + MINUS + '2)² = 4') + ', והיא קודמת לכפל. רק אחריה אפשר לחשב ' + m('4 · (' + MINUS + '3)') + '. הכרטיסים האדומים לא במקומם.');
        else ctx.note('בדיקה: כפל קודם לחיבור. החיבור ' + m(MINUS + '8 + (' + MINUS + '12)') + ' חייב לבוא אחרון, אחרי שיש מכפלה. הכרטיסים האדומים לא במקומם.');
      }
      render();
    }
    els.forEach(function (el, c) {
      el.addEventListener('click', function () { choose(c); });
      el.addEventListener('keydown', function (event) {
        var key = event.key;
        if (key === 'Enter' || key === ' ') { event.preventDefault(); choose(c); return; }
        if (key !== 'ArrowUp' && key !== 'ArrowDown') return;
        event.preventDefault();
        sel = c;
        shift(key === 'ArrowUp' ? -1 : 1);
      });
      ctx.drag(el, {
        start: function () { sel = c; render(); el.focus(); },
        move: function (x, y) { moveTo(c, clamp(Math.round((y - 70) / 50), 0, 2)); render(); }
      });
    });
    ctx.button('הקדם את הכרטיס שנבחר', function () { shift(-1); }, { ghost: true });
    ctx.button('אחר את הכרטיס שנבחר', function () { shift(1); }, { ghost: true });
    ctx.button('בדוק את הסדר', check, { id: 'checkOrder', target: 'checkOrder' });
    ctx.note('בחר כרטיס, והזז אותו בגרירה, בכפתורים או בחיצים. בסוף לחץ על בדוק את הסדר.');
    render();
  }

  function q(tM, ok, bad, win, wrongSay, hints, tip, btn) {
    return {
      mode: 'quiz', tA: 'כמה יוצא ', tM: tM, tB: '?', sub: 'שים לב לסדר הפעולות ולסימנים.',
      tip: tip, btn: btn || 'המשך ←', win: win, wrongSay: wrongSay,
      opts: [{ t: m(ok[0]), c: true, f: ok[1] }].concat(bad.map(function (b) { return { t: m(b[0]), f: b[1] }; })),
      hints: hints
    };
  }

  var steps = [
    {
      mode: 'intro', tA: 'סדר פעולות עם מספרים מכוונים', sub: 'כשיש כמה פעולות, חשוב מה עושים קודם.',
      tip: 'שלום, אני אליהו. באותו ביטוי אפשר לקבל תוצאות שונות, ולכן יש סדר קבוע.',
      emoji: '🧮', eq: 'סוגריים, חזקות, כפל וחילוק, חיבור וחיסור',
      note: 'כפל וחילוק באותה דרגה, וחיבור וחיסור באותה דרגה: בתוך דרגה הולכים משמאל לימין. נתרגם את זה לשלוש צורות הפעלה: גרירה, כפתורים ומקלדת.',
      cue: 'מוכן לראות מה קודם?', btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene', tA: 'מה קודם?', sub: 'הזז את הידית אל הפעולה הראשונה בגרירה, בכפתורים או בחיצים, ואשר ב־Enter.',
      tip: 'כפל וחילוק קודמים לחיבור וחיסור, וסוגריים קודמים לכולם. שלושה ביטויים ברצף.',
      aspect: [402, 170], alt: 'ביטוי חשבוני עם פעולות, ידית שאפשר להזיז אל הפעולה שמבצעים קודם, ושורות שמראות איך הביטוי מתכווץ',
      cue: 'פתור שלושה ביטויים', cueDone: 'כל שלושת הביטויים נפתרו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'calcHere', text: 'הזז את הידית אל הכפל, ואז לחץ על חשב כאן.' }, setup: firstScene
    },
    q('6 + (' + MINUS + '3) · 4', [MINUS + '6', 'כפל קודם: ' + m('(' + MINUS + '3) · 4 = ' + MINUS + '12') + ', ואז ' + m('6 + (' + MINUS + '12) = ' + MINUS + '6') + '.'],
      [['12', 'חיברת קודם ' + m('6 + (' + MINUS + '3) = 3') + ' וכפלת ב־4. כפל קודם לחיבור.'],
        ['18', 'איבדת את הסימן של המכפלה: ' + m('(' + MINUS + '3) · 4') + ' שלילי, ולא ' + m('12') + '. הייתה יוצאת ' + m('6 + 12 = 18') + '.'],
        [MINUS + '18', 'המכפלה נכונה, אבל הפכת את הסימן של 6. החיבור הוא ' + m('6 + (' + MINUS + '12) = ' + MINUS + '6') + '.']],
      'נכון. כפל לפני חיבור.', 'חשב קודם את המכפלה, ושמור על הסימן שלה.',
      ['מה קודם, כפל או חיבור.', 'חשב ' + m('(' + MINUS + '3) · 4') + ' ושמור על הסימן.', 'המכפלה היא ' + m(MINUS + '12') + '. עכשיו חבר אותה ל־6.'],
      'כפל קודם לחיבור, והמכפלה שומרת על הסימן שלה.'),
    q('10 ' + MINUS + ' (' + MINUS + '2) · 5', ['20', 'כפל קודם: ' + m('(' + MINUS + '2) · 5 = ' + MINUS + '10') + '. ואז ' + m('10 ' + MINUS + ' (' + MINUS + '10) = 10 + 10 = 20') + '.'],
      [['60', 'חיסרת קודם: ' + m('10 ' + MINUS + ' (' + MINUS + '2) = 12') + ' וכפלת ב־5. כפל קודם לחיסור.'],
        ['0', 'איבדת את המינוס של ' + m(MINUS + '2') + ': ' + m('10 ' + MINUS + ' 2 · 5 = 0') + '. הסוגריים אומרים שהמספר שלילי.'],
        ['40', 'גם חיסרת קודם וגם איבדת את הסימן של ' + m(MINUS + '2') + ': ' + m('(10 ' + MINUS + ' 2) · 5 = 40') + '.']],
      'נכון. חיסור של מינוס הוא חיבור.', 'חשב את המכפלה ואז חסר בזהירות את הסימן.',
      ['מה קודם, כפל או חיסור.', m('(' + MINUS + '2) · 5') + ' שווה ' + m(MINUS + '10') + '.', 'חיסור של מספר שלילי הוא חיבור: ' + m('10 + 10') + '.'],
      'חיסור של מספר שלילי הוא חיבור של הנגדי שלו.'),
    {
      mode: 'scene', tA: 'מי נכנס לחזקה?', sub: 'הזז את הידית בין בלי סוגריים לעם סוגריים בגרירה, בכפתורים או בחיצים.',
      tip: 'חזקה פועלת רק על מה שצמוד אליה. הסוגריים הם שמחליטים מה הבסיס.',
      aspect: [402, 250], alt: 'ביטוי עם חזקה, הבסיס מודגש, החישוב והערך, ומתחתיו ציר קצר עם ידית שמחליפה בין בלי סוגריים לעם סוגריים',
      cue: 'ראה את ארבעת המצבים', cueDone: 'ראית את כל המצבים. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'togParens', text: 'לחץ על החלף סוגריים, ובדוק מה הבסיס בכל מצב.' }, setup: powScene
    },
    q('' + MINUS + '4² + 5', [MINUS + '11', 'החזקה חלה רק על 4: ' + m('4² = 16') + ', ולכן ' + m(MINUS + '4² = ' + MINUS + '16') + '. אחר כך ' + m(MINUS + '16 + 5 = ' + MINUS + '11') + '.'],
      [['21', 'חישבת ' + m('(' + MINUS + '4)² = 16') + ' כאילו היו סוגריים. אין סוגריים, ולכן המינוס נשאר בחוץ.'],
        ['1', 'חיברת קודם ' + m(MINUS + '4 + 5 = 1') + ' וריבעת. חזקה קודם לחיבור, ואין כאן סוגריים סביב החיבור.'],
        [MINUS + '21', 'ה־' + m(MINUS + '16') + ' נכון, אבל חיסרת 5 במקום להוסיף. הביטוי הוא ' + m(MINUS + '16 + 5') + '.']],
      'נכון. אין סוגריים, ולכן החזקה על 4 בלבד.', 'חשב קודם את החזקה, ורק אחר כך את החיבור.',
      ['על מי החזקה חלה כאן.', 'אין סוגריים סביב ' + m(MINUS + '4') + ', ולכן ' + m('4² = 16') + ' והמינוס נשאר.', 'עכשיו חשב ' + m(MINUS + '16 + 5') + '.'],
      'בלי סוגריים, החזקה חלה רק על המספר שצמוד אליה.'),
    {
      mode: 'scene', tA: 'משמאל לימין', sub: 'בחר איזו פעולה קודמת בגרירה, בכפתורים או בחיצים, ואשר ב־Enter.',
      tip: 'באותה דרגה אין פעולה שקודמת לאחרת. הולכים משמאל לימין, והמכונה מראה את שני הסדרים.',
      aspect: [402, 236], alt: 'ביטוי עם שתי פעולות באותה דרגה, שני כרטיסי פעולה, וחישוב של שני הסדרים האפשריים',
      cue: 'פתור שני ביטויים', cueDone: 'שני הביטויים נפתרו. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'firstA', text: 'לחץ על הכפתור הראשון משמאל: הפעולה שכתובה ראשונה.' }, setup: ltrScene
    },
    q('24 ÷ (' + MINUS + '4) · 3', [MINUS + '18', 'כפל וחילוק באותה דרגה, משמאל לימין: ' + m('24 ÷ (' + MINUS + '4) = ' + MINUS + '6') + ', ואז ' + m('(' + MINUS + '6) · 3 = ' + MINUS + '18') + '.'],
      [[MINUS + '2', 'כפלת קודם ' + m('(' + MINUS + '4) · 3 = ' + MINUS + '12') + ' וחילקת: ' + m('24 ÷ (' + MINUS + '12) = ' + MINUS + '2') + '. כפל לא קודם לחילוק, הולכים משמאל לימין.'],
        ['18', 'הגודל נכון, הסימן שגוי. בביטוי יש רק מינוס אחד, בגורם ' + m(MINUS + '4') + ', ולכן התוצאה שלילית.'],
        ['2', 'כפלת קודם וגם איבדת את הסימן: ' + m('24 ÷ 12 = 2') + '. שתי הטעויות ביחד.']],
      'נכון. משמאל לימין.', 'התחל מהפעולה השמאלית ביותר.',
      ['איזו פעולה כתובה ראשונה.', 'קודם ' + m('24 ÷ (' + MINUS + '4)') + '.', 'עכשיו הכפל את התוצאה ב־3.'],
      'כפל וחילוק נעשים משמאל לימין, בלי שאחד קודם לשני.'),
    {
      mode: 'scene', tA: 'שרשרת חישוב', sub: 'סדר שלושה כרטיסים בגרירה, בכפתורים או בחיצים למעלה ולמטה, ואז לחץ על בדוק את הסדר.',
      tip: 'חזקה, אחר כך כפל, ולבסוף חיבור. כל כרטיס משתמש בתוצאה של הקודם.',
      aspect: [402, 215], alt: 'ביטוי עם חזקה, כפל וחיבור ושלוש משבצות ממוספרות שאליהן מסדרים שלושה כרטיסי חישוב',
      cue: 'סדר את הצעדים ובדוק', cueDone: 'הסדר נכון. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'checkOrder', text: 'הקדם או אחר את הכרטיסים, ואז לחץ על בדוק את הסדר.' }, setup: chainScene
    },
    q('3 ' + MINUS + ' (4 ' + MINUS + ' 7)²', [MINUS + '6', 'סוגריים קודם: ' + m('4 ' + MINUS + ' 7 = ' + MINUS + '3') + '. חזקה: ' + m('(' + MINUS + '3)² = 9') + '. ולבסוף ' + m('3 ' + MINUS + ' 9 = ' + MINUS + '6') + '.'],
      [['12', 'החזקה חלה על ' + m(MINUS + '3') + ' כולו, ולכן ' + m('(' + MINUS + '3)² = 9') + ', לא ' + m(MINUS + '9') + '. אם ' + m(MINUS + '9') + ', אז ' + m('3 ' + MINUS + ' (' + MINUS + '9) = 12') + '.'],
        ['6', 'החזקה נכונה, ' + m('9') + ', אבל הפכת את סדר החיסור: ' + m('9 ' + MINUS + ' 3') + '. הביטוי הוא ' + m('3 ' + MINUS + ' 9') + '.'],
        ['36', 'ריבעת את כל ' + m('3 ' + MINUS + ' (4 ' + MINUS + ' 7)') + '. החזקה חלה רק על הסוגריים שלידה: ' + m('(' + MINUS + '3)²') + '.']],
      'נכון. סוגריים, חזקה, חיסור.', 'התחל מהסוגריים, ואחר כך החזקה.',
      ['מה בתוך הסוגריים.', 'חשב ' + m('4 ' + MINUS + ' 7') + ', ואז ריבע את התוצאה.', 'הערך ' + m('9') + ' מחסרים מ־3, בסדר הזה.'],
      'סוגריים קודם, אחר כך חזקה, ובסוף חיסור.', 'לסיכום ←'),
    {
      mode: 'finish', tA: 'סיימת את סדר הפעולות', sub: 'סוגריים, חזקות, כפל וחילוק, חיבור וחיסור.',
      tip: 'כל הכבוד. עכשיו אתה יודע מה עושים קודם גם עם מספרים מכוונים.',
      cue: 'אפשר לתרגל או לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'דוגמת מפתח: ' + m('10 ' + MINUS + ' (' + MINUS + '2) · 5 = 20'),
      formula: 'סוגריים, חזקות, כפל וחילוק משמאל לימין, ואז חיבור וחיסור משמאל לימין. חזקה חלה על מה שבסוגריים: ' + m('(' + MINUS + '3)² = 9') + ', אבל ' + m(MINUS + '3² = ' + MINUS + '9') + '.'
    }
  ];

  window.NoamGame.boot({
    slug: 'sidur-peulot', mascot: 'אליהו', steps: steps,
    skills: [
      { step: 2, name: 'כפל לפני חיבור', math: '6 + (−3) · 4 = −6' },
      { step: 3, name: 'חיסור של מספר שלילי', math: '10 − (−2) · 5 = 20' },
      { step: 5, name: 'חזקה וסוגריים', math: '−4² + 5 = −11' },
      { step: 7, name: 'משמאל לימין', math: '24 ÷ (−4) · 3 = −18' },
      { step: 9, name: 'סוגריים, חזקה וחיסור', math: '3 − (4 − 7)² = −6' }
    ]
  });
}());
