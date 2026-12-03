/**
 * ישר המספרים והערך המוחלט (כיתה ז׳, נושא 1).
 *
 * The idea: every number is a point on the line, right is bigger, and the
 * absolute value is the distance from zero, so it is never negative.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var W = 402, H = 250;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', GOOD = '#1d7a46';
  var FONT = 'Secular One, sans-serif';
  /** A number with a real minus sign. */
  function fmt(n) { return n < 0 ? '\u2212' + (-n) : String(n); }
  /** An SVG text that never gets reordered by RTL. */
  function T(x, y, str, size, fill, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + size + '"'
      + ' fill="' + fill + '" text-anchor="middle" direction="ltr" font-family="' + FONT + '">' + str + '</text>';
  }
  /** A horizontal number line from lo to hi, a label on every number that fits the step. */
  function axis(lo, hi, x0, u, y, step) {
    var s = '<line x1="12" y1="' + y + '" x2="390" y2="' + y + '" stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round"/>';
    var v;
    for (v = lo; v <= hi; v++) {
      s += '<line x1="' + (x0 + u * v) + '" y1="' + (y - 5) + '" x2="' + (x0 + u * v) + '" y2="' + (y + 5)
        + '" stroke="' + INK + '" stroke-width="' + (v === 0 ? 3 : 1.2) + '"/>';
      if (v % step === 0) s += T(x0 + u * v, y + 26, fmt(v), 11, v === 0 ? INK : MAIN);
    }
    return s;
  }
  /** A focusable point: a big transparent hit circle, a dot and a number. */
  function dot(id, role, label, lo, hi, x, y, fill, txt) {
    return '<g id="' + id + '" tabindex="0" role="' + role + '"'
      + (role === 'slider' ? ' aria-valuemin="' + lo + '" aria-valuemax="' + hi + '"' : '')
      + ' aria-label="' + label + '" style="cursor:pointer"><circle id="' + id + 'H" cx="' + x + '" cy="' + y
      + '" r="24" fill="transparent"/><circle id="' + id + 'C" cx="' + x + '" cy="' + y + '" r="13" fill="' + fill
      + '" stroke="#fff" stroke-width="2"/>' + T(x, y + 5, txt, 12, '#fff', id + 'T') + '</g>';
  }
  var FOCUS = '<style>g[tabindex]:focus{outline:none}g[tabindex]:focus-visible circle:nth-child(2),g[tabindex]:focus-visible rect{stroke:' + INK + ';stroke-width:4}</style>';
  /** Arrow keys, Home and End on a slider. */
  function keys(el, lo, hi, step, get, set, enter) {
    el.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'Enter' && enter) { e.preventDefault(); enter(); return; }
      if (k === 'Home') { e.preventDefault(); set(lo); return; }
      if (k === 'End') { e.preventDefault(); set(hi); return; }
      var d = (k === 'ArrowRight' || k === 'ArrowUp') ? step : ((k === 'ArrowLeft' || k === 'ArrowDown') ? -step : 0);
      if (d) { e.preventDefault(); set(get() + d); }
    });
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ---------- scene 1: place a point ---------- */
  var X1 = 201, U1 = 18, Y1 = 150;
  function placeScene(ctx) {
    var goals = [-4, 3, -7], gi = 0, pos = 0, over = false;
    function px(v) { return X1 + U1 * v; }
    ctx.draw(FOCUS + axis(-10, 10, X1, U1, Y1, 2) + T(201, 70, fmt(goals[0]), 34, WARM, 'goal')
      + dot('pt', 'slider', 'הנקודה הכחולה; הזיזו בחיצים, ובמקש אנטר בודקים', -10, 10, px(0), Y1, MAIN, '0'));
    function render() {
      ctx.el('ptH').setAttribute('cx', px(pos)); ctx.el('ptC').setAttribute('cx', px(pos));
      ctx.el('ptT').setAttribute('x', px(pos)); ctx.el('ptT').textContent = fmt(pos);
      ctx.el('pt').setAttribute('aria-valuenow', pos);
      ctx.caption(m(fmt(pos)));
    }
    function ask() {
      ctx.el('goal').textContent = fmt(goals[gi]);
      ctx.note('מקמו את הנקודה על ' + m(fmt(goals[gi])) + ' ולחצו על בדוק או על אנטר. יעד ' + m(String(gi + 1)) + ' מתוך ' + m('3') + '.');
    }
    function set(n) { n = clamp(n, -10, 10); if (n !== pos && !over) { pos = n; ctx.sfx('tick'); render(); } }
    function check() {
      if (over) return;
      var g = goals[gi];
      if (pos !== g) {
        ctx.sfx('error');
        ctx.note((pos < 0) !== (g < 0) && g !== 0
          ? 'שליליים נמצאים שמאלה מהאפס, וחיוביים ימינה. הנקודה כרגע ב־' + m(fmt(pos)) + '.'
          : 'הנקודה ב־' + m(fmt(pos)) + ' והיעד ' + m(fmt(g)) + '. ספרו את הצעדים על הישר.');
        return;
      }
      gi++; ctx.sfx('correct'); ctx.burst(10);
      if (gi < 3) { ctx.say('נכון. ממשיכים ליעד הבא.', { mood: 'happy' }); ask(); return; }
      over = true;
      ctx.el('goal').textContent = '\u2713';
      ctx.note('מצאת את שלושת המספרים. שליליים משמאל לאפס, וחיוביים מימינו.', 'good');
      ctx.say('כל מספר הוא נקודה על הישר.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    function snap(x) { return clamp(Math.round((x - X1) / U1), -10, 10); }
    ctx.drag(ctx.el('pt'), { move: function (x) { set(snap(x)); }, end: check });
    keys(ctx.el('pt'), -10, 10, 1, function () { return pos; }, set, check);
    ctx.button('שמאלה 1', function () { set(pos - 1); }, { ghost: true, target: 'pl' });
    ctx.button('ימינה 1', function () { set(pos + 1); }, { ghost: true, target: 'pr' });
    ctx.button('לאפס', function () { set(0); }, { ghost: true, target: 'pz' });
    ctx.button('בדוק', check, { target: 'pc' });
    ctx.register('pt', ctx.el('pt'));
    render(); ask();
  }

  /* ---------- scene 2: opposites and distance ---------- */
  function oppScene(ctx) {
    var p = 2, seen = {}, over = false;
    function px(v) { return X1 + U1 * v; }
    ctx.draw(FOCUS + axis(-10, 10, X1, U1, Y1, 2)
      + '<path id="a1" fill="none" stroke="' + MAIN + '" stroke-width="4" stroke-linecap="round"/>'
      + '<path id="a2" fill="none" stroke="' + WARM + '" stroke-width="4" stroke-linecap="round"/>'
      + T(201, 60, '', 20, MAIN, 'l1') + T(201, 240, '', 20, WARM, 'l2')
      + dot('q', 'img', 'הנקודה הכתומה, הנגדי של p', 0, 0, px(-2), Y1, WARM, '\u22122')
      + dot('pp', 'slider', 'הנקודה p; הזיזו בחיצים', -10, 10, px(2), Y1, MAIN, '2'));
    ctx.el('q').removeAttribute('tabindex');
    function arc(id, v, up) {
      var d = Math.abs(v), x = px(v), c = up ? Y1 - 10 - d * 9 : Y1 + 10 + d * 9;
      ctx.el(id).setAttribute('d', 'M ' + X1 + ' ' + Y1 + ' Q ' + ((X1 + x) / 2) + ' ' + c + ' ' + x + ' ' + Y1);
      ctx.el(id).setAttribute('opacity', d ? '1' : '0');
      var lab = ctx.el(up ? 'l1' : 'l2');
      lab.setAttribute('x', (X1 + x) / 2); lab.setAttribute('y', up ? Y1 - 18 - d * 4.5 : Y1 + 36 + d * 4.5);
      lab.textContent = d ? String(d) : '0';
    }
    function render() {
      [['pp', p], ['q', -p]].forEach(function (o) {
        ctx.el(o[0] + 'H').setAttribute('cx', px(o[1])); ctx.el(o[0] + 'C').setAttribute('cx', px(o[1]));
        ctx.el(o[0] + 'T').setAttribute('x', px(o[1])); ctx.el(o[0] + 'T').textContent = fmt(o[1]);
      });
      ctx.el('pp').setAttribute('aria-valuenow', p);
      arc('a1', p, true); arc('a2', -p, false);
      ctx.caption(m('|' + fmt(p) + '| = ' + Math.abs(p)));
    }
    function note() {
      if (over) return;
      var a = Math.abs(p);
      ctx.note(a === 5 && !seen[p]
        ? 'המרחק מאפס הוא ' + m('5') + '. הכתומה מראה מספר נוסף במרחק ' + m('5') + ', והוא ' + m(fmt(-p)) + '. העבירו את p אליו.'
        : 'p הוא ' + m(fmt(p)) + ' והנגדי שלו ' + m(fmt(-p)) + '. המרחק של שניהם מאפס הוא ' + m(String(a)) + '. הזיזו את p עד שהמרחק ' + m('5') + '.');
    }
    function set(n) {
      n = clamp(n, -10, 10);
      if (n === p || over) return;
      p = n; ctx.sfx('tick'); render();
      if (Math.abs(p) === 5) seen[p] = true;
      if (seen[5] && seen[-5]) {
        over = true; ctx.sfx('correct'); ctx.burst(16);
        ctx.note('מצאת ' + m('|5| = |\u22125| = 5') + '. שני מספרים נגדיים נמצאים באותו מרחק מאפס.', 'good');
        ctx.say('ערך מוחלט הוא מרחק מאפס.', { mood: 'happy', attn: true });
        ctx.solved();
      } else { if (Math.abs(p) === 5) ctx.sfx('correct'); note(); }
    }
    function snap(x) { return clamp(Math.round((x - X1) / U1), -10, 10); }
    ctx.drag(ctx.el('pp'), { move: function (x) { set(snap(x)); } });
    keys(ctx.el('pp'), -10, 10, 1, function () { return p; }, set);
    ctx.button('p שמאלה', function () { set(p - 1); }, { ghost: true, target: 'ol' });
    ctx.button('p ימינה', function () { set(p + 1); }, { ghost: true, target: 'or' });
    ctx.button('p לנגדי', function () { set(-p); }, { ghost: true, target: 'on' });
    ctx.register('pp', ctx.el('pp'));
    render(); note();
  }

  /* ---------- scene 3: sort the cards ---------- */
  var X3 = 237, U3 = 36;
  function sortScene(ctx) {
    var arr = [3, -5, 0, -1], sel = 0, over = false;
    function sx(i) { return 26 + 90 * i; }
    var s = FOCUS + axis(-6, 4, X3, U3, 70, 1), i;
    for (i = 0; i < 4; i++) {
      s += '<circle id="d' + i + '" cy="70" r="5" fill="' + LINE + '"/>'
        + '<g id="c' + i + '" tabindex="0" role="button"><rect id="r' + i + '" x="' + sx(i) + '" y="130" width="80" height="60" rx="10" fill="' + SOFT
        + '" stroke="' + MAIN + '" stroke-width="2"/>' + T(sx(i) + 40, 170, '', 26, INK, 't' + i) + '</g>';
    }
    ctx.draw(s);
    function render() {
      arr.forEach(function (v, j) {
        ctx.el('t' + j).textContent = fmt(v);
        ctx.el('c' + j).setAttribute('aria-label', 'כרטיס ' + (j + 1) + ' מתוך 4: ' + fmt(v) + (j === sel ? ', נבחר' : ''));
        ctx.el('r' + j).setAttribute('stroke-width', j === sel ? '5' : '2');
        ctx.el('r' + j).setAttribute('fill', j === sel ? '#fff' : SOFT);
        ctx.el('d' + j).setAttribute('cx', X3 + U3 * v);
        ctx.el('d' + j).setAttribute('r', j === sel ? '10' : '5');
        ctx.el('d' + j).setAttribute('fill', j === sel ? WARM : MAIN);
      });
      ctx.caption(m(arr.map(fmt).join(' , ')));
    }
    function swap(a, b) {
      if (over || b < 0 || b > 3) return false;
      var t = arr[a]; arr[a] = arr[b]; arr[b] = t; sel = b; ctx.sfx('tick'); render(); return true;
    }
    function check() {
      if (over) return;
      var k, bad = -1;
      for (k = 0; k < 3; k++) if (arr[k] > arr[k + 1]) { bad = k; break; }
      if (bad >= 0) {
        ctx.sfx('error');
        ctx.note(m(fmt(arr[bad + 1])) + ' נמצא שמאלה מ־' + m(fmt(arr[bad])) + ' על הישר, ולכן הוא קטן יותר. הקטן ביותר צריך להיות משמאל.');
        return;
      }
      over = true; ctx.sfx('correct'); ctx.burst(16);
      ctx.note('הסדר נכון: ' + m('\u22125 < \u22121 < 0 < 3') + '. ככל שהנקודה שמאלה יותר, המספר קטן יותר.', 'good');
      ctx.say('מימין גדול ומשמאל קטן.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    arr.forEach(function (v, j) {
      var el = ctx.el('c' + j);
      el.addEventListener('focus', function () { if (!over && sel !== j) { sel = j; render(); } });
      el.addEventListener('click', function () { if (sel !== j) { sel = j; render(); } });
      el.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowLeft' ? -1 : (e.key === 'ArrowRight' ? 1 : 0);
        if (d) { e.preventDefault(); if (swap(j, j + d)) ctx.el('c' + (j + d)).focus(); }
        else if (e.key === 'Enter') { e.preventDefault(); check(); }
        else if (e.key === ' ') { e.preventDefault(); sel = j; render(); }
      });
      ctx.drag(el, {
        start: function () { sel = j; render(); },
        move: function (x) {
          var t = clamp(Math.floor((x - 21) / 90), 0, 3);
          while (sel < t) swap(sel, sel + 1);
          while (sel > t) swap(sel, sel - 1);
        },
        end: check
      });
    });
    ctx.button('הזז שמאלה', function () { swap(sel, sel - 1); }, { ghost: true, target: 'sl' });
    ctx.button('הזז ימינה', function () { swap(sel, sel + 1); }, { ghost: true, target: 'sr' });
    ctx.button('בדוק', check, { target: 'sc' });
    ctx.register('c0', ctx.el('c0'));
    ctx.note('בחרו כרטיס וגררו אותו, או הזיזו בכפתורים או בחיצים. הקטן ביותר משמאל. אנטר או בדוק בודקים.');
    render();
  }

  /* ---------- scene 4: every number at a given distance ---------- */
  var X4 = 201, U4 = 36, Y4 = 190, RY = 110;
  function distScene(ctx) {
    var k = 2, markR = false, markL = false, over = false, stage = 1;
    function px(v) { return X4 + U4 * v; }
    function rs() { return k % 2 ? (k / 2).toFixed(1) : String(k / 2); }
    var s = FOCUS + axis(-5, 5, X4, U4, Y4, 1)
      + '<line id="bar" y1="' + RY + '" y2="' + RY + '" stroke="' + WARM + '" stroke-width="5" stroke-linecap="round"/>'
      + '<circle id="gh" cy="' + RY + '" r="9" fill="' + WARM + '" opacity=".5"/>'
      + dot('rh', 'slider', 'ידית המרחק r; הזיזו בחיצים', 0, 10, 0, RY, WARM, '')
      + '<circle id="pr0" cy="' + Y4 + '" r="9" fill="' + MAIN + '"/><circle id="pl0" cy="' + Y4 + '" r="9" fill="' + MAIN + '"/>'
      + T(201, 60, '', 24, INK, 'q4');
    ctx.draw(s);
    function render() {
      ctx.el('rh').setAttribute('aria-valuenow', k / 2);
      ctx.el('rhH').setAttribute('cx', px(k / 2)); ctx.el('rhC').setAttribute('cx', px(k / 2));
      ctx.el('rhT').setAttribute('x', px(k / 2)); ctx.el('rhT').textContent = rs();
      ctx.el('gh').setAttribute('cx', px(-k / 2));
      ctx.el('bar').setAttribute('x1', px(-k / 2)); ctx.el('bar').setAttribute('x2', px(k / 2));
      ctx.el('pr0').setAttribute('cx', px(k / 2)); ctx.el('pl0').setAttribute('cx', px(-k / 2));
      ctx.el('pr0').setAttribute('fill', markR ? GOOD : MAIN); ctx.el('pl0').setAttribute('fill', markL ? GOOD : MAIN);
      ctx.el('q4').textContent = stage === 1 ? '|x| = ' + rs() : '|x| = 0';
      ctx.caption(m(stage === 1 ? 'r = ' + rs() : 'r = 0'));
    }
    function set(n) {
      n = clamp(n, 0, 10);
      if (n === k || stage === 2) return;
      k = n; markR = false; markL = false; ctx.sfx('tick'); render();
      ctx.note(k === 5 ? 'עכשיו סמנו את שני המספרים שמרחקם מאפס ' + m('2.5') + ': הימני והשמאלי.' : 'הזיזו את r עד ' + m('2.5') + '. כרגע r הוא ' + m(rs()) + '.');
    }
    function mark(right) {
      if (stage === 2) return;
      if (k !== 5) { ctx.sfx('error'); ctx.note('קודם הזיזו את r ל־' + m('2.5') + '. כרגע r הוא ' + m(rs()) + '.'); return; }
      if (right) markR = true; else markL = true;
      ctx.sfx('correct'); render();
      if (markR && markL) {
        stage = 2; k = 0; render();
        ctx.el('ya').disabled = false; ctx.el('yb').disabled = false;
        ctx.note('מצאת ' + m('2.5') + ' וגם ' + m('\u22122.5') + '. עכשיו אתגר: ' + m('|x| = 0') + '. כמה מספרים מקיימים את זה?');
      } else ctx.note('סומן ' + m(right ? '2.5' : '\u22122.5') + '. חסר המספר בצד השני של האפס.');
    }
    function answer(one) {
      if (over || stage !== 2) return;
      if (!one) { ctx.sfx('error'); ctx.note('רק האפס נמצא במרחק ' + m('0') + ' מאפס. אין לו נגדי שונה ממנו, ולכן יש מספר אחד.'); return; }
      over = true; ctx.sfx('correct'); ctx.burst(16);
      ctx.note('נכון. ' + m('|x| = 0') + ' מתקיים רק ב־' + m('x = 0') + '. לכל מרחק גדול מאפס יש שני מספרים.', 'good');
      ctx.say('מרחק חיובי נותן שני מספרים, ומרחק אפס נותן אחד.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    ctx.drag(ctx.el('rh'), { move: function (x) { set(Math.round((x - X4) / (U4 / 2))); } });
    keys(ctx.el('rh'), 0, 10, 1, function () { return k; }, set);
    ctx.button('מרחק \u2212' + '0.5', function () { set(k - 1); }, { ghost: true, target: 'rm' });
    ctx.button('מרחק +0.5', function () { set(k + 1); }, { ghost: true, target: 'rp' });
    ctx.button('סמן את הימני', function () { mark(true); }, { target: 'mr' });
    ctx.button('סמן את השמאלי', function () { mark(false); }, { target: 'ml' });
    ctx.button('מספר אחד', function () { answer(true); }, { ghost: true, target: 'ya' }).id = 'ya';
    ctx.button('שני מספרים', function () { answer(false); }, { ghost: true, target: 'yb' }).id = 'yb';
    ctx.el('ya').disabled = true; ctx.el('yb').disabled = true;
    ctx.register('rh', ctx.el('rh'));
    ctx.note('הזיזו את r עד ' + m('2.5') + ' בגרירה, בכפתורים או בחיצים.');
    render();
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'ישר המספרים', tM: '|\u22127| = 7', tB: '',
      sub: 'כל מספר הוא נקודה על ישר. בוא נגלה מה אומר הערך המוחלט.',
      tip: 'שלום, אני אליהו. נמקם מספרים על הישר, נסדר אותם, ונמדוד מרחק מאפס.',
      emoji: '📏',
      eq: m('|\u22127| = |7| = 7'),
      note: 'אפשר לשחק בגרירה, בכפתורי המסך או במקלדת: Tab, חיצים, אנטר.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מקמו על הישר',
      sub: 'גררו את הנקודה, או השתמשו בכפתורים או בחיצים במקלדת, ומקמו אותה על שלושה מספרים.',
      tip: 'שליליים משמאל לאפס. מקמו את הנקודה על ' + m('\u22124') + ', אחר כך על ' + m('3') + ' ועל ' + m('\u22127') + '.',
      cue: 'מקמו את שלושת היעדים',
      cueDone: 'הצלחת. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ישר מספרים אופקי מ־מינוס עשר עד עשר עם נקודה כחולה שאפשר להזיז',
      nudge: { target: 'pt', text: 'הזיזו את הנקודה בגרירה, בכפתורים או בחיצים.' },
      setup: placeScene
    },
    {
      mode: 'quiz',
      tA: 'מי קטן יותר?',
      sub: m('\u22123.5') + ' או ' + m('\u22123') + '. הסתכלו מי נמצא שמאלה על הישר.',
      tip: 'המספר שנמצא יותר שמאלה הוא הקטן יותר.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('\u22123.5') + ' נמצא שמאלה מ־' + m('\u22123') + '.',
      wrongSay: 'דמיינו את שני המספרים על הישר. מי נמצא שמאלה?',
      opts: [
        { t: '\u22123.5', c: true, f: 'הוא נמצא שמאלה מ־' + m('\u22123') + ' על הישר, ולכן הוא קטן יותר.' },
        { t: '\u22123', f: m('3') + ' קטן מ־' + m('3.5') + ', אבל עם מינוס הסדר מתהפך. ' + m('\u22123.5') + ' נמצא שמאלה, ולכן הוא קטן יותר.' },
        { t: 'הם שווים', f: 'הם נמצאים בשתי נקודות שונות על הישר, ולכן אינם שווים.' },
        { t: 'אי אפשר לדעת', f: 'אפשר. מספיק לראות מי נמצא שמאלה על הישר.' }
      ],
      hints: [
        'מקמו את שני המספרים על הישר. איזה מהם רחוק יותר משמאל לאפס?',
        m('\u22123.5') + ' נמצא בין ' + m('\u22124') + ' ל־' + m('\u22123') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'נגדיים ומרחק מאפס',
      sub: 'הזיזו את p בגרירה, בכפתורים או בחיצים. הנקודה הכתומה היא הנגדי של p.',
      tip: 'הזיזו את p עד שהמרחק מאפס הוא ' + m('5') + ', ואז מצאו את המספר הנוסף במרחק ' + m('5') + '.',
      cue: 'מצאו את ' + m('5') + ' ואת ' + m('\u22125'),
      cueDone: 'ראית ששניהם במרחק 5. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ישר מספרים עם נקודה כחולה p ונקודה כתומה שהיא הנגדי של p, וקשתות המראות את המרחק מאפס',
      nudge: { target: 'pp', text: 'הזיזו את p בגרירה, בכפתורים או בחיצים.' },
      setup: oppScene
    },
    {
      mode: 'quiz',
      tA: 'כמה זה ', tM: '|\u22127| + |3|', tB: '?',
      sub: 'מחשבים כל מרחק מאפס לפני שמחברים.',
      tip: 'ערך מוחלט הוא מרחק מאפס, ומרחק אינו שלילי.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('7 + 3 = 10') + ', שני מרחקים מאפס.',
      wrongSay: 'חשבו קודם כל ערך מוחלט לחוד.',
      opts: [
        { t: '10', c: true, f: m('|\u22127| = 7') + ' ו־' + m('|3| = 3') + ', וביחד ' + m('10') + '.' },
        { t: '\u22124', f: 'זה ' + m('\u22127 + 3') + ' בלי ערך מוחלט. הערך המוחלט של כל מספר נלקח לפני החיבור.' },
        { t: '4', f: 'חיסרת ' + m('3') + ' מ־' + m('7') + '. כאן מחברים את שני המרחקים מאפס.' },
        { t: '\u221210', f: 'ערך מוחלט אינו שלילי, ולכן אי אפשר לקבל ' + m('\u221210') + '.' }
      ],
      hints: [
        'מה המרחק של ' + m('\u22127') + ' מאפס?',
        m('|\u22127| = 7') + ' ו־' + m('|3| = 3') + '. מה עושים עכשיו?'
      ]
    },
    {
      mode: 'scene',
      tA: 'מסדרים מהקטן אל הגדול',
      sub: 'סדרו ארבעה כרטיסים מהקטן משמאל אל הגדול מימין. גררו, או בחרו כרטיס והזיזו בכפתורים או בחיצים.',
      tip: 'כל כרטיס מופיע גם כנקודה על הישר למעלה. הקטן ביותר נמצא הכי שמאלה.',
      cue: 'סדרו ולחצו בדוק',
      cueDone: 'הסדר נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ישר מספרים קטן וארבעה כרטיסי מספרים שאפשר להחליף ביניהם כדי לסדר מהקטן אל הגדול',
      nudge: { target: 'c0', text: 'בחרו כרטיס והזיזו אותו שמאלה או ימינה.' },
      setup: sortScene
    },
    {
      mode: 'quiz',
      tA: 'איזה סידור הוא מהקטן אל הגדול?',
      sub: 'המספרים: ' + m('3 , \u22125 , 0 , \u22121') + '.',
      tip: 'שליליים משמאל לאפס, ומבין השליליים הרחוק מאפס הוא הקטן.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('\u22125 < \u22121 < 0 < 3') + '.',
      wrongSay: 'התחילו מהמספר הכי שמאלי על הישר.',
      opts: [
        { t: '\u22125 , \u22121 , 0 , 3', c: true, f: 'השליליים משמאל לאפס, ו־' + m('\u22125') + ' רחוק יותר משמאל מ־' + m('\u22121') + '.' },
        { t: '\u22121 , \u22125 , 0 , 3', f: 'סידרתם את השליליים לפי הספרה הקטנה, אבל ' + m('\u22125') + ' קטן מ־' + m('\u22121') + '.' },
        { t: '0 , \u22121 , \u22125 , 3', f: 'האפס גדול מכל מספר שלילי ולכן אינו פותח את הסדר.' },
        { t: '3 , 0 , \u22121 , \u22125', f: 'זה סידור מהגדול אל הקטן.' }
      ],
      hints: [
        'מי מהמספרים נמצא הכי שמאלה על הישר?',
        'מבין ' + m('\u22125') + ' ו־' + m('\u22121') + ', מי רחוק יותר משמאל לאפס?'
      ]
    },
    {
      mode: 'scene',
      tA: 'כל המספרים במרחק נתון',
      sub: 'הרחיבו את r מאפס בגרירה, בכפתורים או בחיצים, וסמנו את כל המספרים שמרחקם מאפס הוא r.',
      tip: 'הזיזו את r עד ' + m('2.5') + ', וסמנו את שתי הנקודות הסימטריות.',
      cue: 'מצאו את כל ה־x',
      cueDone: 'מצאת את כולם. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ישר מספרים עם ידית מרחק r שמאפס יוצאות ממנה שתי נקודות סימטריות משני צדי האפס',
      nudge: { target: 'rh', text: 'הזיזו את ידית המרחק בגרירה, בכפתורים או בחיצים.' },
      setup: distScene
    },
    {
      mode: 'quiz',
      tA: 'אילו מספרים מקיימים ', tM: '|x| = 2.5', tB: '?',
      sub: 'חשבו על כל המספרים שנמצאים במרחק ' + m('2.5') + ' מאפס.',
      tip: 'יש נקודה אחת בצד ימין של האפס, ומה בצד שמאל?',
      btn: 'המשך ←',
      win: 'נכון. שני המספרים נמצאים במרחק ' + m('2.5') + ' מאפס.',
      wrongSay: 'בדקו גם את הצד השני של האפס.',
      opts: [
        { t: m('2.5') + ' וגם ' + m('\u22122.5'), c: true, f: 'שני המספרים נמצאים במרחק ' + m('2.5') + ' מאפס, אחד בכל צד.' },
        { t: 'רק ' + m('2.5'), f: 'מרחק ' + m('2.5') + ' מאפס יש גם בצד השמאלי, ב־' + m('\u22122.5') + '.' },
        { t: 'רק ' + m('\u22122.5'), f: 'מרחק ' + m('2.5') + ' מאפס יש גם בצד הימני, ב־' + m('2.5') + '.' },
        { t: 'אין מספר כזה', f: 'יש, והערך המוחלט יכול להיות עשרוני.' }
      ],
      hints: [
        'כמה צעדים של ' + m('2.5') + ' אפשר ללכת מאפס ימינה, וכמה שמאלה?',
        'ימינה מגיעים ל־' + m('2.5') + '. ומה שמאלה?'
      ]
    },
    {
      mode: 'quiz',
      tA: 'כמה זה ', tM: '\u2212(\u22124)', tB: '?',
      sub: 'הסימן הראשון מבקש את הנגדי של ' + m('\u22124') + '.',
      tip: 'הנגדי של מספר נמצא בצד השני של האפס.',
      btn: 'לסיכום ←',
      win: 'נכון. הנגדי של ' + m('\u22124') + ' הוא ' + m('4') + '.',
      wrongSay: 'איפה נמצא הנגדי של ' + m('\u22124') + ' ביחס לאפס?',
      opts: [
        { t: '4', c: true, f: 'הנגדי של ' + m('\u22124') + ' הוא ' + m('4') + ', ולכן ' + m('\u2212(\u22124) = 4') + '.' },
        { t: '\u22124', f: 'זה ' + m('\u22124') + ' עצמו. כאן לוקחים את הנגדי שלו, בצד השני של האפס.' },
        { t: '8', f: 'חיברתם ' + m('4') + ' ו־' + m('4') + '. הסימון ' + m('\u2212(\u22124)') + ' אינו חיבור.' },
        { t: '0', f: 'האפס הוא הנגדי של האפס בלבד.' }
      ],
      hints: [
        'באיזה צד של האפס נמצא ' + m('\u22124') + '? והנגדי שלו?',
        'המרחק מאפס נשאר ' + m('4') + ', והצד מתהפך.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת את ישר המספרים',
      sub: 'ערך מוחלט הוא המרחק מאפס, ולכן הוא אף פעם לא שלילי. ימין גדול משמאל, ולכן ' + m('\u22129 < \u22122') + '.',
      tip: 'כל הכבוד. עכשיו אתה יודע לקרוא מספרים ומרחקים על הישר.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'מה שגילית:',
      formula: m('|\u22127| = |7| = 7')
    }
  ];
  window.NoamGame.boot({
    slug: 'kav-hamisparim-erech-mochlat',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'השוואת עשרוני שלילי', math: '\u22123.5 , \u22123' },
      { step: 4, name: 'ערך מוחלט כמרחק', math: '|\u22127| + |3|' },
      { step: 6, name: 'סידור מספרים מכוונים', math: '\u22125 < \u22121 < 0 < 3' },
      { step: 8, name: 'שני פתרונות לערך מוחלט', math: '|x| = 2.5' },
      { step: 9, name: 'הנגדי של מספר', math: '\u2212(\u22124)' }
    ]
  });
}());
