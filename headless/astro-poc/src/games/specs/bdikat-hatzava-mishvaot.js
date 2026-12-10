/**
 * בדיקת הצבה ושקילות במשוואות — an engine game (grade 7, topic 33).
 *
 * The idea: a solution is a number that makes both sides equal. You check it by
 * computing each side on its own, and you keep an equation equivalent only by
 * doing the same thing to both sides (never multiplying by 0).
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;

  var W = 402;
  /* The palette of this game, from its theme in src/lib/eliyahuGames.ts. */
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var GOOD = '#1d7a46', GOOD_SOFT = '#e9f9ef', BAD = '#b91c1c', BAD_SOFT = '#fdecec';
  var FONT = 'Secular One, sans-serif';
  var BTN = 'min-height:48px;min-width:56px;padding:6px 12px;border-radius:12px;border:2px solid ' + LINE
    + ';background:#fff;color:' + INK + ';font-size:16px;font-weight:700;cursor:pointer;font-family:inherit';
  var FOCUS = '<style>#sceneExtra button:focus-visible{outline:3px solid ' + MAIN + ';outline-offset:2px}</style>';
  var MINUS = '\u2212';

  /** A linear expression a·x + b as text. */
  function ex(a, b) {
    if (a === 0) return String(b).replace('-', MINUS);
    var s = a === 1 ? 'x' : a + 'x';
    if (b > 0) s += ' + ' + b; else if (b < 0) s += ' ' + MINUS + ' ' + (-b);
    return s;
  }

  /** a·v + b spelled out as a substitution. */
  function sub(a, b, v) {
    var s = a === 1 ? String(v) : a + ' \u00B7 ' + v;
    if (b > 0) s += ' + ' + b; else if (b < 0) s += ' ' + MINUS + ' ' + (-b);
    return s;
  }

  /** Two cards joined by an equals sign: the left side and the right side. */
  function row(y, id, lw) {
    var rw = 352 - lw, ty = y + 33;
    return '<rect id="' + id + 'L" x="10" y="' + y + '" width="' + lw + '" height="50" rx="12"/>'
      + '<rect id="' + id + 'R" x="' + (40 + lw) + '" y="' + y + '" width="' + rw + '" height="50" rx="12"/>'
      + '<text id="' + id + 'E" x="' + (25 + lw) + '" y="' + ty + '" font-size="26" text-anchor="middle"'
      + ' font-family="' + FONT + '">=</text>'
      + '<text id="' + id + 'Lt" x="' + (10 + lw / 2) + '" y="' + ty + '" font-size="21" text-anchor="middle"'
      + ' font-family="' + FONT + '"></text>'
      + '<text id="' + id + 'Rt" x="' + (40 + lw + rw / 2) + '" y="' + ty + '" font-size="21" text-anchor="middle"'
      + ' font-family="' + FONT + '"></text>';
  }

  /** Fill a row: st is good (green), bad (red) or empty; eq overrides the sign. */
  function paint(ctx, id, l, r, st, eq) {
    var c = st === 'good' ? GOOD : st === 'bad' ? BAD : INK;
    var f = st === 'good' ? GOOD_SOFT : st === 'bad' ? BAD_SOFT : SOFT;
    ['L', 'R'].forEach(function (k) {
      var rect = ctx.el(id + k);
      rect.setAttribute('fill', f);
      rect.setAttribute('stroke', c);
      rect.setAttribute('stroke-width', '2');
      ctx.el(id + k + 't').setAttribute('fill', c);
    });
    ctx.el(id + 'Lt').textContent = l;
    ctx.el(id + 'Rt').textContent = r;
    ctx.el(id + 'E').setAttribute('fill', c);
    ctx.el(id + 'E').textContent = eq || (st === 'bad' ? '\u2260' : '=');
  }

  /* ---------- scene 1: check by substitution ---------- */
  function subScene(ctx) {
    var v = 0, found = false;
    var ticks = '<line x1="31" y1="150" x2="371" y2="150" stroke="' + LINE + '" stroke-width="4" stroke-linecap="round"/>';
    for (var i = 0; i <= 10; i++) {
      ticks += '<line x1="' + (31 + i * 34) + '" y1="140" x2="' + (31 + i * 34) + '" y2="160" stroke="' + LINE
        + '" stroke-width="2"/><text x="' + (31 + i * 34) + '" y="188" font-size="14" text-anchor="middle" fill="' + INK
        + '" font-family="' + FONT + '">' + i + '</text>';
    }
    ctx.draw(row(8, 'a', 250) + row(70, 'b', 250) + ticks
      + '<style>#hd:focus-visible{outline:3px solid ' + MAIN + ';outline-offset:2px}</style>'
      + '<g id="hd" tabindex="0" role="slider" style="cursor:ew-resize"'
      + ' aria-label="ערך x. החצים ימינה ושמאלה משנים את הערך, ו-Enter מאשר פתרון"'
      + ' aria-valuemin="0" aria-valuemax="10" aria-valuenow="0">'
      + '<rect x="-28" y="120" width="56" height="60" fill="transparent"/>'
      + '<circle cx="0" cy="150" r="17" fill="' + MAIN + '"/>'
      + '<text id="hdT" x="0" y="157" font-size="18" fill="#fff" text-anchor="middle" font-family="' + FONT + '">0</text></g>');
    paint(ctx, 'a', '3x ' + MINUS + ' 2', '10', '');
    function render() {
      var lv = 3 * v - 2;
      ctx.el('hd').setAttribute('transform', 'translate(' + (31 + v * 34) + ',0)');
      ctx.el('hd').setAttribute('aria-valuenow', String(v));
      ctx.el('hdT').textContent = String(v);
      paint(ctx, 'b', sub(3, -2, v) + ' = ' + lv, '10', lv === 10 ? 'good' : 'bad');
      ctx.caption(m('x = ' + v));
      ctx.note(lv === 10
        ? 'האגף השמאלי ' + m(String(lv)) + ' והאגף הימני ' + m('10') + ' שווים. אשר ש' + m('x = ' + v) + ' הוא פתרון.'
        : 'האגף השמאלי ' + m(String(lv).replace('-', MINUS)) + ' והאגף הימני ' + m('10') + ' לא שווים. נסה ערך אחר.',
        lv === 10 ? 'good' : null);
    }
    function setV(nv) {
      nv = Math.max(0, Math.min(10, nv));
      if (nv !== v) { v = nv; ctx.sfx('tick'); render(); }
    }
    function confirm() {
      if (found) return;
      if (3 * v - 2 === 10) {
        found = true;
        ctx.sfx('correct');
        ctx.burst(16);
        ctx.note('בדיקה: ' + m('3 \u00B7 4 ' + MINUS + ' 2 = 10') + ', ובאגף הימני ' + m('10') + '. שני האגפים שווים, ולכן '
          + m('x = 4') + ' הוא פתרון.', 'good');
        ctx.say('מצאת פתרון. חישבת את שני האגפים ובדקת שהם שווים.', { mood: 'happy', attn: true });
        ctx.solved();
      } else {
        ctx.sfx('error');
        ctx.note('ב־' + m('x = ' + v) + ' האגף השמאלי הוא ' + m(String(3 * v - 2).replace('-', MINUS)) + ' ולא ' + m('10')
          + '. זה לא פתרון.', null);
      }
    }
    ctx.drag(ctx.el('hd'), {
      move: function (x) { setV(Math.round((x - 31) / 34)); }
    });
    ctx.el('hd').addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowUp') setV(v + 1);
      else if (k === 'ArrowLeft' || k === 'ArrowDown') setV(v - 1);
      else if (k === 'Home') setV(0);
      else if (k === 'End') setV(10);
      else if (k === 'Enter' || k === ' ') confirm();
      else return;
      e.preventDefault();
    });
    var less = ctx.button(MINUS + '1', function () { setV(v - 1); }, { target: 'less', ghost: true });
    var more = ctx.button('+1', function () { setV(v + 1); }, { target: 'more', ghost: true });
    less.setAttribute('aria-label', 'הקטן את x ב־1');
    more.setAttribute('aria-label', 'הגדל את x ב־1');
    ctx.button('זה פתרון', confirm, { target: 'confirm' });
    render();
  }

  /* ---------- scene 2: match a solution to each equation ---------- */
  function matchScene(ctx) {
    var eqs = [{ a: 2, b: 3, r: 15, s: 6 }, { a: 1, b: 5, r: 12, s: 7 }, { a: 4, b: 0, r: 20, s: 5 }];
    var cards = [7, 5, 6], sel = null, placed = [null, null, null];
    var box = ctx.extra(FOCUS + '<div style="display:flex;flex-direction:column;gap:10px;align-items:stretch">'
      + '<div data-cards style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap" dir="ltr"></div>'
      + '<div data-eqs style="display:flex;flex-direction:column;gap:8px" dir="ltr"></div></div>');
    var cbox = box.querySelector('[data-cards]'), ebox = box.querySelector('[data-eqs]');
    ctx.draw('<text x="201" y="60" font-size="20" text-anchor="middle" fill="' + INK + '" font-family="' + FONT
      + '">בחר כרטיס ואז משוואה</text>');
    function render() {
      cbox.innerHTML = '';
      cards.forEach(function (c) {
        var used = placed.indexOf(c) >= 0;
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('style', BTN + (sel === c ? ';border-color:' + MAIN + ';background:' + SOFT : ''));
        b.textContent = 'x = ' + c;
        b.setAttribute('aria-pressed', String(sel === c));
        b.disabled = used;
        b.hidden = used;
        b.addEventListener('click', function () { sel = sel === c ? null : c; ctx.sfx('click'); render(); });
        cbox.appendChild(b);
      });
      ebox.innerHTML = '';
      eqs.forEach(function (q, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('style', BTN + ';text-align:center' + (placed[i] ? ';border-color:' + GOOD + ';background:' + GOOD_SOFT : ''));
        b.textContent = ex(q.a, q.b) + ' = ' + q.r + (placed[i] ? '   \u2190   x = ' + placed[i] + ' \u2713' : '');
        b.disabled = !!placed[i];
        b.addEventListener('click', function () { put(i); });
        ebox.appendChild(b);
      });
    }
    function put(i) {
      var q = eqs[i];
      if (sel === null) { ctx.note('קודם בחר כרטיס מספר, ואז לחץ על המשוואה.', null); return; }
      var lv = q.a * sel + q.b;
      if (lv === q.r) {
        placed[i] = sel;
        ctx.sfx('correct');
        ctx.note('בדיקה: ' + m(sub(q.a, q.b, sel) + ' = ' + lv) + ' והאגף הימני ' + m(String(q.r)) + '. שווים, ולכן זה פתרון.', 'good');
        sel = null;
        render();
        if (placed.every(function (p) { return p; })) {
          ctx.burst(18);
          ctx.say('כל שלוש המשוואות קיבלו פתרון, וכל אחד נבדק בהצבה.', { mood: 'happy', attn: true });
          ctx.solved();
        } else {
          var next = ebox.querySelector('button:not([disabled])');
          if (next) next.focus();
        }
      } else {
        ctx.sfx('error');
        ctx.note('בהצבה ' + m('x = ' + sel) + ': ' + m(sub(q.a, q.b, sel) + ' = ' + lv + ' \u2260 ' + q.r)
          + '. האגפים שונים, אז זה לא הפתרון של המשוואה הזאת.', null);
        sel = null;
        render();
      }
    }
    box.addEventListener('keydown', function (e) {
      var list = [].slice.call(box.querySelectorAll('button:not([disabled])'));
      var at = list.indexOf(document.activeElement);
      var d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
      if (!d || !list.length) return;
      e.preventDefault();
      list[(at + d + list.length) % list.length].focus();
    });
    ctx.register('eqs', box);
    render();
  }

  /* ---------- scene 3: act on both sides ---------- */
  function sidesScene(ctx) {
    var OPS = [
      { t: 'חסר 5', k: 'add', n: -5 }, { t: 'הוסף 3', k: 'add', n: 3 },
      { t: 'כפל ב־2', k: 'mul', n: 2 }, { t: 'כפל ב־0', k: 'mul', n: 0 }
    ];
    var SIDES = [{ t: 'אגף שמאלי', key: 'l', c: 'L' }, { t: 'אגף ימני', key: 'r', c: 'R' }, { t: 'שני האגפים', key: 'b', c: 'B' }];
    var op = -1, seen = { both: false, one: false, zero: false };
    var box = ctx.extra(FOCUS + '<div tabindex="0" data-k aria-label="לחצו 1 עד 4 לבחירת פעולה, ואז L או R או B לבחירת אגף"'
      + ' style="display:flex;flex-direction:column;gap:8px;border-radius:12px">'
      + '<div data-ops style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"></div>'
      + '<div data-sides style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"></div></div>');
    var obox = box.querySelector('[data-ops]'), sbox = box.querySelector('[data-sides]');
    ctx.draw(row(10, 'a', 250) + row(74, 'b', 250));
    paint(ctx, 'a', 'x + 5', '12', 'good');
    paint(ctx, 'b', 'x + 5', '12', 'good');
    function menu() {
      obox.innerHTML = '';
      OPS.forEach(function (o, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('style', BTN + (op === i ? ';border-color:' + MAIN + ';background:' + SOFT : ''));
        b.setAttribute('aria-pressed', String(op === i));
        b.textContent = (i + 1) + ' \u00B7 ' + o.t;
        b.addEventListener('click', function () { op = i; ctx.sfx('click'); menu(); });
        obox.appendChild(b);
      });
    }
    sbox.innerHTML = '';
    SIDES.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('style', BTN);
      b.textContent = s.c + ' \u00B7 ' + s.t;
      b.addEventListener('click', function () { apply(s.key); });
      sbox.appendChild(b);
    });
    function apply(side) {
      if (op < 0) { ctx.note('קודם בחר פעולה: מספר מ־1 עד 4, או לחיצה על אחד הכפתורים.', null); return; }
      var o = OPS[op], a = 1, b = 5, r = 12;
      if (side !== 'r') { if (o.k === 'add') b += o.n; else { a *= o.n; b *= o.n; } }
      if (side !== 'l') { if (o.k === 'add') r += o.n; else r *= o.n; }
      var lv = a * 7 + b, eq = lv === r;
      var both = side === 'b';
      var zero = both && o.k === 'mul' && o.n === 0;
      paint(ctx, 'b', ex(a, b), String(r).replace('-', MINUS), zero ? 'bad' : eq ? 'good' : 'bad', zero ? '=' : null);
      var msg;
      if (zero) {
        seen.zero = true;
        ctx.sfx('error');
        msg = 'כפלת את שני האגפים ב־' + m('0') + ' ונשאר ' + m('0 = 0') + '. זה נכון לכל מספר, והפתרון ' + m('x = 7')
          + ' אבד. זו לא פעולה שקולה.';
      } else if (both) {
        seen.both = true;
        ctx.sfx('correct');
        msg = 'עשית אותה פעולה בשני האגפים. בהצבה ' + m('x = 7') + ' מקבלים ' + m(lv + ' = ' + r)
          + ', ולכן ' + m('x = 7') + ' עדיין פתרון. המשוואה שקולה.';
      } else {
        seen.one = true;
        ctx.sfx('error');
        msg = 'עשית את הפעולה באגף אחד בלבד. בהצבה ' + m('x = 7') + ' מקבלים ' + m(String(lv).replace('-', MINUS) + ' \u2260 '
          + String(r).replace('-', MINUS)) + '. השוויון נשבר.';
      }
      var n = (seen.both ? 1 : 0) + (seen.one ? 1 : 0) + (seen.zero ? 1 : 0);
      ctx.note(msg + ' (נוסו ' + n + ' מתוך 3 סוגי ניסויים)', zero || !both ? null : 'good');
      if (n === 3) {
        ctx.burst(16);
        ctx.say('ראית שלושה דברים: שני האגפים שומרים, אגף אחד שובר, וכפל ב־' + m('0') + ' מאבד את הפתרון.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    box.addEventListener('keydown', function (e) {
      var k = e.key, i = '1234'.indexOf(k);
      if (i >= 0 && k.length === 1) { op = i; ctx.sfx('click'); menu(); e.preventDefault(); return; }
      var s = String(k).toLowerCase();
      if (s === 'l' || s === 'r' || s === 'b') { apply(s); e.preventDefault(); }
    });
    ctx.register('ops', box);
    menu();
    ctx.caption(m('x = 7'));
  }

  /* ---------- scene 4: are two equations equivalent? ---------- */
  function sameScene(ctx) {
    var subbed = false, done = false;
    ctx.draw(row(10, 'a', 176) + row(72, 'b', 176));
    paint(ctx, 'a', '3x + 5', '2x + 9', '');
    paint(ctx, 'b', 'x', '4', '');
    var box = ctx.extra(FOCUS + '<div tabindex="0" data-k aria-label="לחצו 1 עבור שקולות או 2 עבור לא שקולות"'
      + ' style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;border-radius:12px">'
      + '<button type="button" data-c="1" style="' + BTN + '" disabled>1 \u00B7 שקולות</button>'
      + '<button type="button" data-c="2" style="' + BTN + '" disabled>2 \u00B7 לא שקולות</button></div>');
    var cs = [].slice.call(box.querySelectorAll('button'));
    function choose(c) {
      if (!subbed || done) {
        if (!subbed) ctx.note('קודם לחץ על "הצב x = 4 בשתיהן".', null);
        return;
      }
      if (c === 1) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(16);
        ctx.note('בשתיהן ' + m('x = 4') + ' הוא פתרון: ' + m('3 \u00B7 4 + 5 = 17') + ' ו־' + m('2 \u00B7 4 + 9 = 17')
          + '. ואם מחסרים ' + m('2x') + ' ו־' + m('5') + ' משני האגפים של הראשונה מקבלים ' + m('x = 4')
          + '. אותו פתרון, ולכן שקולות.', 'good');
        ctx.say('שתי המשוואות שקולות: אותו פתרון בדיוק.', { mood: 'happy', attn: true });
        ctx.solved();
      } else {
        ctx.sfx('error');
        ctx.note('בדוק שוב את ההצבה: בשתי המשוואות שני האגפים שווים ב־' + m('x = 4') + ', וגם הפעולות בין שתיהן נעשו בשני האגפים. לכן הן שקולות.', null);
      }
    }
    cs.forEach(function (b) {
      b.addEventListener('click', function () { choose(Number(b.getAttribute('data-c'))); });
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === '1' || e.key === '2') { e.preventDefault(); choose(Number(e.key)); }
    });
    var go = ctx.button('הצב x = 4 בשתיהן', function () {
      if (subbed) return;
      subbed = true;
      ctx.sfx('click');
      paint(ctx, 'a', '3 \u00B7 4 + 5 = 17', '2 \u00B7 4 + 9 = 17', 'good');
      paint(ctx, 'b', '4', '4', 'good');
      cs.forEach(function (b) { b.disabled = false; });
      ctx.note('בשתי המשוואות, שני האגפים שווים. עכשיו סמן: שקולות או לא שקולות?');
      cs[0].focus();
    }, { target: 'go' });
    ctx.register('go', go);
    ctx.register('choices', box);
    ctx.caption(m('x = 4'));
    ctx.note('שתי משוואות שונות. האם יש להן אותו פתרון?');
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'האם המספר הזה ', tM: '', tB: 'פתרון?',
      sub: 'פתרון הוא מספר שמציבים במקום x, ושני האגפים יוצאים שווים. נבדוק בעצמנו.',
      tip: 'שלום, אני אליהו. נבדוק בהצבה, ונגלה אילו פעולות שומרות על המשוואה.',
      emoji: '\uD83D\uDD0D',
      eq: m('3x ' + MINUS + ' 2 = 10'),
      note: 'כל סצנה אפשר להפעיל בכפתורי המסך ובמקלדת, ובסצנה הראשונה גם בגרירה.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'בודקים בהצבה',
      sub: 'גרור את העיגול על ציר המספרים, או השתמש בכפתורים ובחצים, ובדוק מתי שני האגפים שווים.',
      tip: 'מחשבים כל אגף בנפרד, ואז משווים. ירוק אומר ששניהם שווים.',
      cue: 'מצא ערך ש־x הוא פתרון ואשר אותו',
      cueDone: 'מצאת פתרון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 200],
      alt: 'שני כרטיסים של המשוואה ושל ההצבה, וציר מספרים מאפס עד עשרה עם עיגול שאפשר להזיז',
      nudge: { target: 'more', text: 'לחץ על פלוס אחד או גרור את העיגול, ובדוק את שני האגפים.' },
      setup: subScene
    },
    {
      mode: 'quiz',
      tA: 'האם ', tM: 'x = 3', tB: ' פתרון?',
      sub: 'נתונה המשוואה ' + m('5x ' + MINUS + ' 4 = 11') + '. האם ' + m('x = 3') + ' הוא פתרון שלה?',
      tip: 'מציבים, מחשבים את כל האגף השמאלי, ומשווים לאגף הימני.',
      btn: 'המשך ←',
      win: 'נכון. חישבת את כל האגף ובדקת מול הימני.',
      wrongSay: 'חשב את כל האגף השמאלי, כולל הכפל וגם החיסור.',
      opts: [
        { t: 'כן, כי שני האגפים שווים ' + m('11'), c: true, f: 'מציבים: ' + m('5 \u00B7 3 ' + MINUS + ' 4 = 15 ' + MINUS + ' 4 = 11') + ', ולכן שני האגפים שווים.' },
        { t: 'לא, כי ' + m('5 \u00B7 3 = 15') + ' ו־' + m('15') + ' אינו ' + m('11'), f: 'חישבת רק את הכפל ושכחת להפחית ' + m('4') + '. עוד לא חישבת את כל האגף.' },
        { t: 'לא, כי ' + m('3 ' + MINUS + ' 4 = ' + MINUS + '1'), f: 'הצבת רק בחלק מהביטוי. הכפל ב־' + m('5') + ' שייך לאגף.' },
        { t: 'כן, כי ' + m('5 + 3 = 8'), f: 'כפל הוחלף בחיבור, וזו לא הצבה נכונה. ' + m('5x') + ' פירושו ' + m('5') + ' כפול ' + m('x') + '.' }
      ],
      hints: [
        'קודם מחשבים ' + m('5 \u00B7 3') + ', ורק אחר כך מחסרים.',
        'אחרי ההצבה האגף השמאלי הוא ' + m('15 ' + MINUS + ' 4') + '. האם זה שווה לאגף הימני?'
      ]
    },
    {
      mode: 'scene',
      tA: 'כמה פתרונות יש?',
      sub: 'התאם לכל משוואה את הפתרון שלה. בחר כרטיס ואז משוואה, בכפתורים או במקלדת עם Tab, Enter וחצים.',
      tip: 'כל התאמה נבדקת בהצבה. התאמה שגויה תראה שני אגפים שונים.',
      cue: 'התאם את שלושת הכרטיסים',
      cueDone: 'כל ההתאמות נכונות. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 90],
      alt: 'שלוש משוואות וכרטיסי מספרים להתאמה ביניהם',
      nudge: { target: 'eqs', text: 'בחר כרטיס מספר ואז לחץ על המשוואה שהוא פותר.' },
      setup: matchScene
    },
    {
      mode: 'quiz',
      tA: 'איזה מספר פותר?',
      sub: 'איזה מהערכים הוא פתרון של ' + m('4x ' + MINUS + ' 3 = 13') + '?',
      tip: 'אפשר להציב כל ערך ולבדוק אם האגף השמאלי יוצא ' + m('13') + '.',
      btn: 'המשך ←',
      win: 'נכון. רק ערך אחד נותן שוויון.',
      wrongSay: 'הצב את הערך בביטוי ובדוק אם יוצא ' + m('13') + '.',
      opts: [
        { t: 'x = 4', c: true, f: m('4 \u00B7 4 ' + MINUS + ' 3 = 16 ' + MINUS + ' 3 = 13') + '. שני האגפים שווים.' },
        { t: 'x = 2', f: m('4 \u00B7 2 ' + MINUS + ' 3 = 5') + ', ולא ' + m('13') + '.' },
        { t: 'x = 3', f: m('4 \u00B7 3 ' + MINUS + ' 3 = 9') + ', ולא ' + m('13') + '.' },
        { t: 'x = 10', f: m('4 \u00B7 10 ' + MINUS + ' 3 = 37') + ', ולא ' + m('13') + '.' }
      ],
      hints: [
        'נסה את הערכים אחד אחד, וחשב כל פעם את האגף השמאלי.',
        'חפש ערך שבו ' + m('4x') + ' יוצא ' + m('16') + ', כי ' + m('16 ' + MINUS + ' 3 = 13') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'פעולה בשני האגפים',
      sub: 'בחר פעולה (1 עד 4) ואגף (L, R או B), בלחיצה או במקלדת. נסה את שלושת סוגי הניסויים.',
      tip: 'כל ניסוי מתחיל מ־' + m('x + 5 = 12') + '. בדוק אם ' + m('x = 7') + ' עדיין פתרון.',
      cue: 'נסה: שני אגפים, אגף אחד וכפל ב־0',
      cueDone: 'ראית את שלושתם. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 135],
      alt: 'המשוואה המקורית וקלף שמראה את המשוואה אחרי הפעולה שבחרת',
      nudge: { target: 'ops', text: 'בחר פעולה ואז אגף, וראה אם השוויון נשמר.' },
      setup: sidesScene
    },
    {
      mode: 'quiz',
      tA: 'איזו משוואה שקולה?',
      sub: 'איזו משוואה שקולה ל־' + m('x + 5 = 12') + '?',
      tip: 'חיסרו אותו מספר משני האגפים, והשוו את הפתרון.',
      btn: 'המשך ←',
      win: 'נכון. חיסור ' + m('5') + ' משני האגפים נותן ' + m('x = 7') + '.',
      wrongSay: 'איזו פעולה עושים לשני האגפים כדי להישאר עם x לבד?',
      opts: [
        { t: 'x = 7', c: true, f: 'חיסרנו ' + m('5') + ' משני האגפים וקיבלנו ' + m('x = 7') + '. אותו פתרון.' },
        { t: 'x = 17', f: 'הוספת ' + m('5') + ' במקום לחסר. ' + m('17 + 5 = 22') + ', לא ' + m('12') + '.' },
        { t: 'x = 60', f: 'כפלת ' + m('12') + ' ב־' + m('5') + '. ' + m('60 + 5 = 65') + ', לא ' + m('12') + '.' },
        { t: 'x = ' + MINUS + '7', f: 'שינית סימן בלי סיבה. ' + m(MINUS + '7 + 5 = ' + MINUS + '2') + ', לא ' + m('12') + '.' }
      ],
      hints: [
        'שתי משוואות שקולות אם יש להן אותו פתרון. מה הפתרון של ' + m('x + 5 = 12') + '?',
        'מחסרים ' + m('5') + ' משני האגפים.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'איזו פעולה שוברת?',
      sub: 'איזו פעולה על שני האגפים של ' + m('3x = 12') + ' אינה שומרת על הפתרון?',
      tip: 'הפתרון הוא ' + m('x = 4') + '. בדוק מה קורה לו אחרי כל פעולה.',
      btn: 'המשך ←',
      win: 'נכון. כפל ב־' + m('0') + ' הופך כל משוואה ל־' + m('0 = 0') + '.',
      wrongSay: 'בדוק איזו פעולה מאבדת את הפתרון ' + m('x = 4') + '.',
      opts: [
        { t: 'לכפול את שני האגפים ב־' + m('0'), c: true, f: 'מתקבל ' + m('0 = 0') + ', שנכון לכל ' + m('x') + '. איבדנו את הפתרון, ולכן זו לא פעולה שקולה.' },
        { t: 'להוסיף ' + m('5') + ' לשני האגפים', f: 'מתקבל ' + m('3x + 5 = 17') + ', ועדיין ' + m('x = 4') + ' הוא הפתרון. הפעולה שקולה.' },
        { t: 'לחלק את שני האגפים ב־' + m('3'), f: 'מתקבל ' + m('x = 4') + ', שקולה. חילוק ב־' + m('3') + ' בשני האגפים מותר.' },
        { t: 'לחסר ' + m('2x') + ' משני האגפים', f: 'מתקבל ' + m('x = 12 ' + MINUS + ' 2x') + '. בהצבה ' + m('4 = 12 ' + MINUS + ' 8 = 4') + ', ולכן הפתרון נשמר.' }
      ],
      hints: [
        'חפש פעולה שהופכת את שני האגפים לאפס.',
        'מה הפתרון של ' + m('0 = 0') + '? האם הוא רק ' + m('4') + '?'
      ]
    },
    {
      mode: 'scene',
      tA: 'שתי משוואות שקולות?',
      sub: 'הצב ' + m('x = 4') + ' בשתי המשוואות, ואז סמן שקולות או לא שקולות. אפשר ללחוץ, או להקיש 1 או 2.',
      tip: 'שקולות פירושו אותו פתרון. בדוק את ההצבה בשתיהן.',
      cue: 'הצב, ואז בחר שקולות או לא שקולות',
      cueDone: 'קבעת נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 135],
      alt: 'שתי משוואות זו מעל זו, שלוש איקס ועוד חמש שווה שתי איקס ועוד תשע, ואיקס שווה ארבע',
      nudge: { target: 'go', text: 'לחץ על כפתור ההצבה, ובדוק את שני האגפים בכל משוואה.' },
      setup: sameScene
    },
    {
      mode: 'quiz',
      tA: 'האם ', tM: 'x = 4', tB: ' פתרון?',
      sub: 'נתונה ' + m('3x + 5 = 2x + 9') + '. האם ' + m('x = 4') + ' הוא פתרון שלה?',
      tip: 'חשב את שני האגפים בנפרד, גם כש־x מופיע בשניהם.',
      btn: 'המשך ←',
      win: 'נכון. שני האגפים יצאו שווים.',
      wrongSay: 'חשב כל אגף לחוד: ' + m('3x + 5') + ' ואחר כך ' + m('2x + 9') + '.',
      opts: [
        { t: 'כן, כי שני האגפים שווים ' + m('17'), c: true, f: m('3 \u00B7 4 + 5 = 17') + ' ו־' + m('2 \u00B7 4 + 9 = 17') + '. שווים.' },
        { t: 'לא, כי השמאלי ' + m('17') + ' והימני ' + m('13'), f: 'חישבת את ' + m('2 \u00B7 4 + 9') + ' כ־' + m('13') + ', כלומר חיברת ' + m('4 + 9') + '. קודם כפל: ' + m('2 \u00B7 4 = 8') + ', ו־' + m('8 + 9 = 17') + '.' },
        { t: 'לא, כי x מופיע בשני האגפים', f: 'נעלם בשני האגפים לא פוסל בדיקת הצבה. מציבים בכל מקום.' },
        { t: 'כן, כי ' + m('4') + ' קטן מ־' + m('9'), f: 'גודל המספר אינו הוכחה. צריך לחשב את שני האגפים.' }
      ],
      hints: [
        'הצב ' + m('4') + ' בכל מקום שבו כתוב ' + m('x') + ', בשני האגפים.',
        'האגף השמאלי הוא ' + m('12 + 5') + '. כמה הוא האגף הימני?'
      ]
    },
    {
      mode: 'quiz',
      tA: 'מקדם שלילי',
      sub: 'האם ' + m('x = 3') + ' הוא פתרון של ' + m('7 ' + MINUS + ' 2x = 1') + '?',
      tip: 'הכפל קודם: ' + m('2') + ' כפול ' + m('3') + ', ורק אחר כך מחסרים מ־' + m('7') + '.',
      btn: 'לסיכום ←',
      win: 'נכון. כפל לפני חיסור.',
      wrongSay: 'חשב את ' + m('2 \u00B7 3') + ' קודם, ואז חסר אותו מ־' + m('7') + '.',
      opts: [
        { t: 'כן, כי ' + m('7 ' + MINUS + ' 2 \u00B7 3 = 7 ' + MINUS + ' 6 = 1'), c: true, f: 'האגף השמאלי יוצא ' + m('1') + ', כמו הימני. פתרון.' },
        { t: 'לא, כי ' + m('(7 ' + MINUS + ' 2) \u00B7 3 = 15'), f: 'חיסרת לפני הכפל. הכפל ' + m('2 \u00B7 3') + ' קודם.' },
        { t: 'לא, כי ' + m('7 + 6 = 13'), f: 'חיסור ' + m('2x') + ' פירושו להפחית ' + m('6') + ' מ־' + m('7') + ', לא להוסיף.' },
        { t: 'כן, כי ' + m('3') + ' קטן מ־' + m('7'), f: 'גודל המספר אינו הוכחה. צריך לחשב: ' + m('7 ' + MINUS + ' 6 = 1') + '.' }
      ],
      hints: [
        'הצב ' + m('3') + ' במקום ' + m('x') + ': ' + m('7 ' + MINUS + ' 2 \u00B7 3') + '.',
        m('2 \u00B7 3 = 6') + '. כמה זה ' + m('7 ' + MINUS + ' 6') + '?'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת לבדוק משוואות',
      sub: 'מציבים, מחשבים את שני האגפים ובודקים שהם שווים. כל פעולה עושים לשני האגפים, ולעולם לא כופלים ב־0.',
      tip: 'כל הכבוד. עכשיו אתה יודע לבדוק פתרון ולשמור על משוואה שקולה.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'הכלל שגילית:',
      formula: m('a = b \u21D2 a + c = b + c , a \u00B7 c = b \u00B7 c (c \u2260 0)')
    }
  ];

  window.NoamGame.boot({
    slug: 'bdikat-hatzava-mishvaot',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'בדיקה בהצבה', math: '5x ' + MINUS + ' 4 = 11' },
      { step: 4, name: 'מציאת הפתרון', math: '4x ' + MINUS + ' 3 = 13' },
      { step: 6, name: 'משוואה שקולה', math: 'x + 5 = 12' },
      { step: 7, name: 'פעולה שאינה שקולה', math: '3x = 12' },
      { step: 9, name: 'x בשני האגפים', math: '3x + 5 = 2x + 9' },
      { step: 10, name: 'מקדם שלילי', math: '7 ' + MINUS + ' 2x = 1' }
    ]
  });
}());
