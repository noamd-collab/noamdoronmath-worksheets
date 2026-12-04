/**
 * מילים ואותיות: שפה אלגברית עם אליהו (כיתה ז׳, נושא 22).
 * Scene 1 builds expressions from words with blocks, scene 2 reads expressions back into words,
 * scene 3 shows that one letter is one number everywhere (a slider for n).
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = PAL.warm, WARM_SOFT = PAL.warmSoft, GOOD = PAL.good, GOOD_SOFT = PAL.goodSoft;
  var MUTED = '#475569';
  var MINUS = '\u2212';
  var NUM = 'font-family="Secular One, sans-serif" direction="ltr"';
  var HEB = 'font-family="Heebo, sans-serif"';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function numText(x, y, size, fill, id, anchor, text) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" ' + NUM + ' font-size="' + size + '" fill="' + fill + '">' + (text || '') + '</text>';
  }
  function hebText(x, y, size, fill, anchor, text, id) {
    if (anchor === 'end') anchor = 'start';
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle')
      + '" ' + HEB + ' font-size="' + size + '" font-weight="700" fill="' + fill + '">' + text + '</text>';
  }
  function btnCss(bg, bd) {
    return 'min-height:44px;min-width:44px;font:400 22px "Secular One",sans-serif;color:' + INK + ';background:' + bg
      + ';border:2px solid ' + bd + ';border-radius:12px;cursor:pointer';
  }
  function showExpr(toks) {
    var out = '';
    toks.forEach(function (t, i) {
      if (t === '+' || t === MINUS) out += i === 0 ? t : ' ' + t + ' ';
      else out += t;
    });
    return out;
  }
  /* ---------- scene 1: words to an expression ---------- */
  var ROUNDS = [
    {
      story: 'כתוב ביטוי למספר שגדול ב־' + m('7') + ' מ־' + m('x') + '.',
      pool: ['x', '7', '+', MINUS, '5'],
      ok: ['x+7', '7+x'],
      good: 'נכון! "גדול ב־" הוא חיבור: ' + m('x + 7') + ' (וגם ' + m('7 + x') + ' מתאים).',
      notes: {
        '7x': m('7x') + ' הוא ' + m('x') + ' שבע פעמים. "גדול ב־7" פירושו להוסיף 7: ' + m('x + 7') + '.',
        'x7': 'כשמספר כופל אות כותבים קודם את המספר. וכאן בכלל צריך חיבור, ' + m('x + 7') + '.',
        'x\u22127': 'גדול ב־' + m('7') + ' פירושו להוסיף ' + m('7') + ', לא להחסיר. ' + m('x \u2212 7') + ' קטן מ־' + m('x') + '.',
        '5x': m('5x') + ' הוא ' + m('x + x + x + x + x') + '. המספר בבקשה הוא ' + m('7') + ', והפעולה היא חיבור.',
        'x': 'זה רק ' + m('x') + '. צריך להוסיף לו ' + m('7') + '.',
        'x7+': 'הסדר שגוי. ' + m('x + 7') + ': אות, חיבור ומספר.'
      },
      fb: 'עוד לא. "גדול ב־" פירושו חיבור. מה מוסיפים, ולאיזה מספר?'
    },
    {
      story: 'כתוב ביטוי למספר שגדול פי ' + m('3') + ' מ־' + m('n') + '.',
      pool: ['3', 'n', '+', MINUS, '4'],
      ok: ['3n'],
      good: 'נכון! "פי" הוא כפל: ' + m('3n') + '. כותבים את המספר לפני האות, ובלי סימן חיבור.',
      notes: {
        'n+3': '"פי" הוא כפל ו־"ב־" הוא חיבור. ' + m('n + 3') + ' הוא גדול ב־' + m('3') + ', ולא פי ' + m('3') + '. נסה ' + m('n = 10') + ': פי ' + m('3') + ' הוא ' + m('30') + ', לא ' + m('13') + '.',
        '3+n': m('3 + n') + ' הוא חיבור. פי ' + m('3') + ' הוא ' + m('3n') + '.',
        'n3': 'כשמספר כופל אות כותבים קודם את המספר: ' + m('3n') + ', לא ' + m('n3') + '.',
        '3\u2212n': 'פי ' + m('3') + ' אינו חיסור. הכפל נכתב ' + m('3n') + '.',
        '3': 'חסרה האות ' + m('n') + '. פי ' + m('3') + ' מ־' + m('n') + ' מתחיל ב־' + m('3') + ' ונגמר ב־' + m('n') + '.',
        'n': 'זה רק ' + m('n') + '. צריך אותו פי ' + m('3') + '.'
      },
      fb: 'עוד לא. "פי" פירושו כפל. כותבים את המספר ואחריו את האות.'
    },
    {
      story: 'כתוב ביטוי למספר שקטן ב־' + m('2') + ' מפי ' + m('4') + ' מ־' + m('k') + '.',
      pool: ['4', 'k', '2', MINUS, '+'],
      ok: ['4k\u22122', '\u22122+4k'],
      good: 'נכון! קודם פי ' + m('4') + ': ' + m('4k') + ', ואחר כך קטן ב־' + m('2') + ': ' + m('4k \u2212 2') + '.',
      notes: {
        '2\u22124k': 'הסדר חשוב. מורידים ' + m('2') + ' מתוך ' + m('4k') + ', לכן ' + m('4k \u2212 2') + '. הביטוי ' + m('2 \u2212 4k') + ' הוא ' + m('2') + ' פחות ' + m('4k') + '.',
        '4k+2': '"קטן ב־" הוא חיסור. ' + m('4k + 2') + ' גדול ב־' + m('2') + ' מ־' + m('4k') + '.',
        '4+k\u22122': 'פי ' + m('4') + ' מ־' + m('k') + ' הוא ' + m('4k') + ', כפל. ' + m('4 + k') + ' הוא חיבור.',
        '4k': 'יש כבר ' + m('4k') + ', אבל עוד לא הורדת ממנו ' + m('2') + '.',
        '4k2': 'בין ' + m('4k') + ' ל־' + m('2') + ' חסר סימן פעולה: מחסירים.',
        'k4\u22122': 'כשמספר כופל אות כותבים קודם את המספר: ' + m('4k') + ', לא ' + m('k4') + '.'
      },
      fb: 'עוד לא. קודם בנה "פי 4 מ־k", ואחר כך הורד ממנו 2.'
    }
  ];
  function wordsScene(ctx) {
    var rnd = 0, toks = [], solvedR = [false, false, false];
    var CX = [49, 125, 201, 277, 353], PY = 172, MAXT = 5;
    var svgHtml = hebText(390, 26, 15, MUTED, 'end', 'הביטוי שלך')
      + '<rect x="21" y="38" width="360" height="74" rx="16" fill="#ffffff" stroke="' + MAIN + '" stroke-width="2.5"/>'
      + hebText(201, 83, 15, MUTED, 'middle', 'לחץ או גרור בלוקים לכאן', 'barHint')
      + numText(201, 92, 40, INK, 'barTxt', 'middle', '')
      + hebText(390, 140, 15, MUTED, 'end', 'בלוקים לבחירה');
    CX.forEach(function (cx, i) {
      svgHtml += '<g id="tok' + i + '" tabindex="0" role="button" aria-label="" transform="translate(' + cx + ' ' + PY + ')">'
        + '<rect x="-34" y="-32" width="68" height="64" fill="transparent" style="cursor:grab"/>'
        + '<rect x="-28" y="-24" width="56" height="48" rx="12" fill="' + WARM_SOFT + '" stroke="' + WARM
        + '" stroke-width="2.5" style="pointer-events:none"/>'
        + '<text id="tokT' + i + '" y="9" text-anchor="middle" ' + NUM + ' font-size="28" fill="' + INK
        + '" style="pointer-events:none"></text></g>';
    });
    ctx.draw(svgHtml);
    var box = ctx.extra('<div id="storyBox" style="background:' + SOFT + ';border:1.5px solid ' + LINE
      + ';border-radius:12px;padding:10px 12px;font:600 15px/1.5 Heebo,sans-serif;color:' + INK + ';text-align:right"></div>'
      + '<div id="tray" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px" dir="ltr"></div>');
    var storyBox = box.querySelector('#storyBox'), tray = box.querySelector('#tray');
    function tokName(t) { return t === MINUS ? 'מינוס' : t === '+' ? 'פלוס' : t; }
    function render() {
      ctx.el('barTxt').textContent = showExpr(toks);
      ctx.el('barHint').setAttribute('display', toks.length ? 'none' : 'inline');
    }
    function addTok(t) {
      if (solvedR[rnd]) { ctx.sfx('error'); ctx.note('הביטוי הזה כבר נכון. לחץ על "המשפט הבא".'); return; }
      if (toks.length >= MAXT) { ctx.sfx('error'); ctx.note('הביטוי מלא (חמישה בלוקים לכל היותר). מחק בלוק אחרון או נקה.'); return; }
      toks.push(t);
      ctx.sfx('tick');
      render();
      ctx.note('הביטוי עכשיו: ' + m(showExpr(toks)) + '. אפשר להוסיף עוד בלוק או ללחוץ על "בדוק".');
    }
    function undo() {
      if (solvedR[rnd] || !toks.length) return;
      toks.pop();
      ctx.sfx('click');
      render();
      ctx.note(toks.length ? 'מחקת בלוק. הביטוי: ' + m(showExpr(toks)) + '.' : 'הביטוי ריק. בחר בלוקים.');
    }
    function loadRound() {
      var R = ROUNDS[rnd];
      storyBox.innerHTML = '<b>משפט ' + (rnd + 1) + ' מתוך 3.</b> ' + R.story;
      tray.innerHTML = '';
      R.pool.forEach(function (t, i) {
        ctx.el('tokT' + i).textContent = t;
        ctx.el('tok' + i).setAttribute('aria-label', 'בלוק ' + tokName(t) + '. Enter, רווח או חץ ימינה מוסיף לביטוי, חץ שמאלה מוחק את הבלוק האחרון');
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = t;
        b.setAttribute('aria-label', 'הוסף לביטוי את ' + tokName(t));
        b.setAttribute('dir', 'ltr');
        b.style.cssText = btnCss(WARM_SOFT, WARM);
        b.addEventListener('click', function () { addTok(R.pool[i]); });
        tray.appendChild(b);
        if (i === 0) ctx.register('tkB0', b);
      });
      render();
    }
    CX.forEach(function (cx, i) {
      var g = ctx.el('tok' + i);
      g.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight' || event.key === 'ArrowUp') {
          event.preventDefault();
          addTok(ROUNDS[rnd].pool[i]);
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'Backspace') {
          event.preventDefault();
          undo();
        }
      });
      var sx = 0, sy = 0, mx = 0, my = 0;
      ctx.drag(g, {
        start: function (x, y) { sx = x; sy = y; mx = 0; my = 0; },
        move: function (x, y) {
          mx = x - sx; my = y - sy;
          g.setAttribute('transform', 'translate(' + (cx + mx) + ' ' + (PY + my) + ')');
        },
        end: function () {
          g.setAttribute('transform', 'translate(' + cx + ' ' + PY + ')');
          if (Math.hypot(mx, my) < 12 || PY + my < 135) addTok(ROUNDS[rnd].pool[i]);
        }
      });
    });
    function check() {
      var R = ROUNDS[rnd], key = toks.join('');
      if (solvedR[rnd]) { ctx.note('הביטוי הזה כבר נכון. לחץ על "המשפט הבא".', 'good'); return; }
      if (!toks.length) { ctx.sfx('error'); ctx.note('עוד אין ביטוי. בחר בלוקים לפי המשפט.'); return; }
      if (R.ok.indexOf(key) >= 0) {
        solvedR[rnd] = true;
        ctx.sfx('correct');
        ctx.burst(rnd === 2 ? 18 : 8);
        ctx.note(R.good, 'good');
        if (solvedR[0] && solvedR[1] && solvedR[2]) {
          ctx.say('תרגמת שלושה משפטים לביטויים. "ב־" הוא חיבור או חיסור, "פי" הוא כפל.', { mood: 'happy', attn: true });
          ctx.solved();
        }
        return;
      }
      ctx.sfx('error');
      var last = toks[toks.length - 1];
      if (last === '+' || last === MINUS) {
        ctx.note('הביטוי ' + m(showExpr(toks)) + ' נגמר בסימן פעולה. אחרי הסימן צריך להיות מספר או אות.');
        return;
      }
      ctx.note(R.notes[key] || R.fb);
    }
    ctx.button('מחק בלוק אחרון', undo, { id: 'undoBtn', ghost: true });
    ctx.button('נקה', function () {
      if (solvedR[rnd]) return;
      toks = [];
      ctx.sfx('click');
      render();
      ctx.note('ניקית את הביטוי. בנה אותו מחדש.');
    }, { id: 'clrBtn', ghost: true });
    ctx.button('בדוק', check, { id: 'chkBtn', target: 'chkBtn' });
    ctx.button('המשפט הבא', function () {
      if (!solvedR[rnd]) { ctx.sfx('error'); ctx.note('קודם בנה ביטוי נכון למשפט הזה ולחץ על "בדוק".'); return; }
      if (rnd === 2) { ctx.note('פתרת את שלושת המשפטים. אפשר להמשיך לשלב הבא.', 'good'); return; }
      rnd += 1;
      toks = [];
      ctx.sfx('click');
      loadRound();
      ctx.note('משפט חדש. בנה את הביטוי.');
    }, { id: 'nextBtn', ghost: true });
    loadRound();
    ctx.note('קרא את המשפט ובנה ממנו ביטוי: גרור בלוקים לתיבה, הקש על כפתור, או השתמש במקלדת (Tab, Enter, חיצים).');
  }
  /* ---------- scene 2: an expression back to words ---------- */
  var W_A = 'מספר שהוכפל בשתיים ואחר כך נוסף לו 5';
  var W_B = 'מספר שנוסף לו 5 ואחר כך הוכפל בשתיים';
  var EX = [
    {
      e: '2x + 5', ok: 1,
      c: [
        [W_B, 'הסדר הפוך. זה ' + m('2(x + 5)') + ': קודם מוסיפים 5 ואחר כך מכפילים. ב־' + m('2x + 5') + ' מכפילים קודם.'],
        [W_A, ''],
        ['פי 5 מפי 2 ממספר', '"פי" הוא כפל, ולכן זה ' + m('10x') + '. ב־' + m('2x + 5') + ' ה־5 מתווסף בחיבור.']
      ],
      win: 'מכפילים בשתיים ואחר כך מוסיפים 5.'
    },
    {
      e: '2(x + 5)', ok: 0,
      c: [
        [W_B, ''],
        [W_A, 'זה ' + m('2x + 5') + '. כאן הסוגריים אומרים שקודם מוסיפים 5 ורק אז מכפילים בשתיים.'],
        ['גדול ב־2 מפי 5 ממספר', 'זה ' + m('5x + 2') + ': "ב־" הוא חיבור ו"פי" הוא כפל. כאן הכפל חל על הסכום.']
      ],
      win: 'הסוגריים: קודם מוסיפים 5, ואחר כך מכפילים בשתיים.'
    },
    {
      e: '5x \u2212 2', ok: 2,
      c: [
        ['קטן ב־5 מפי 2 ממספר', 'זה ' + m('2x \u2212 5') + '. המספרים התחלפו: כאן מכפילים בחמש ומחסירים 2.'],
        ['מספר שמחסירים ממנו 2 ואחר כך מכפילים בחמש', 'זה ' + m('5(x \u2212 2)') + '. ב־' + m('5x \u2212 2') + ' מכפילים קודם ומחסירים אחר כך.'],
        ['מספר שהוכפל בחמש ואחר כך מחסירים ממנו 2', '']
      ],
      win: 'מכפילים בחמש ואחר כך מחסירים 2.'
    }
  ];
  function readScene(ctx) {
    var e = 0, solvedE = [false, false, false], DY = [96, 148, 200];
    var out = hebText(390, 20, 14, MUTED, 'end', '', 'hd')
      + '<rect x="14" y="28" width="374" height="56" rx="14" fill="#ffffff" stroke="' + MAIN + '" stroke-width="2.5"/>'
      + numText(201, 68, 34, INK, 'slotT', 'middle', '');
    DY.forEach(function (y, j) {
      out += '<g id="cd' + j + '" tabindex="0" role="button" aria-label="">'
        + '<rect id="cr' + j + '" x="14" y="' + y + '" width="374" height="46" rx="12" fill="' + WARM_SOFT + '" stroke="' + WARM + '" stroke-width="2.5" style="cursor:grab"/>'
        + hebText(372, y + 29, 14, INK, 'end', '', 'ct' + j).replace('<text ', '<text style="pointer-events:none" ')
        + numText(32, y + 31, 22, MUTED, '', 'middle', String(j + 1)).replace('<text ', '<text style="pointer-events:none" ') + '</g>';
    });
    ctx.draw(out);
    var box = ctx.extra('<div id="asg" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"></div>');
    var asg = box.querySelector('#asg');
    var btns = [];
    function render() {
      var E = EX[e];
      ctx.el('hd').textContent = 'ביטוי ' + (e + 1) + ' מתוך 3' + (solvedE[e] ? ': הותאם' : '');
      ctx.el('slotT').textContent = E.e;
      E.c.forEach(function (c, j) {
        ctx.el('ct' + j).textContent = c[0];
        var good = solvedE[e] && j === E.ok;
        ctx.el('cr' + j).setAttribute('fill', good ? GOOD_SOFT : WARM_SOFT);
        ctx.el('cr' + j).setAttribute('stroke', good ? GOOD : WARM);
        ctx.el('cd' + j).setAttribute('aria-label', 'כרטיס ' + (j + 1) + ': ' + c[0] + '. Enter או רווח משייך לביטוי ' + E.e + ', חצים למעלה ולמטה עוברים בין כרטיסים');
      });
    }
    function assign(j) {
      var E = EX[e];
      if (solvedE[e]) { ctx.sfx('error'); ctx.note('הביטוי הזה כבר הותאם. עבור לביטוי אחר בכפתורים.'); return; }
      if (j === E.ok) {
        solvedE[e] = true;
        ctx.sfx('correct');
        ctx.burst(8);
        render();
        ctx.note('נכון! ' + m(E.e) + ': ' + E.win, 'good');
        if (solvedE[0] && solvedE[1] && solvedE[2]) {
          ctx.say('קראת שלושה ביטויים חזרה למילים. הסדר והסוגריים קובעים.', { mood: 'happy', attn: true });
          ctx.solved();
        }
        return;
      }
      ctx.sfx('error');
      ctx.note(E.c[j][1]);
    }
    function go(d) {
      e = (e + d + 3) % 3;
      ctx.sfx('click');
      render();
      ctx.note('הביטוי הנבחר: ' + m(EX[e].e) + '. בחר כרטיס שמתאים לו.');
    }
    [0, 1, 2].forEach(function (j) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'שייך כרטיס ' + (j + 1);
      b.style.cssText = 'min-height:44px;min-width:44px;font:700 15px Heebo,sans-serif;color:' + INK + ';background:' + WARM_SOFT + ';border:2px solid ' + WARM + ';border-radius:12px;cursor:pointer;padding:0 12px';
      b.addEventListener('click', function () { assign(j); });
      asg.appendChild(b);
      btns.push(b);
      if (j === 0) ctx.register('asg0', b);
      var g = ctx.el('cd' + j);
      g.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); assign(j); }
        else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          ctx.el('cd' + ((j + (event.key === 'ArrowDown' ? 1 : 2)) % 3)).focus();
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); go(event.key === 'ArrowRight' ? 1 : -1); }
      });
      var sy = 0, my = 0;
      ctx.drag(g, {
        start: function (x, y) { sy = y; my = 0; },
        move: function (x, y) { my = y - sy; g.setAttribute('transform', 'translate(0 ' + my + ')'); },
        end: function () {
          g.setAttribute('transform', '');
          if (Math.abs(my) < 12 || DY[j] + my < 88) assign(j);
        }
      });
    });
    ctx.button('הביטוי הקודם', function () { go(-1); }, { id: 'prevBtn', ghost: true });
    ctx.button('הביטוי הבא', function () { go(1); }, { id: 'nextBtn', ghost: true });
    render();
    ctx.note('התאם לכל ביטוי את המשפט שלו: גרור כרטיס אל התיבה, לחץ "שייך כרטיס", או בחר כרטיס במקלדת (חצים ו־Enter).');
  }
  /* ---------- scene 3: one letter, one number ---------- */
  var LO = 0, HI = 10, TX0 = 41, TW = 320, TY = 56;
  var GOALS = [
    ['האחות בת 9', function (n) { return n + 3 === 9; }],
    ['האב בן 24', function (n) { return 4 * n === 24; }],
    ['האב בן 20', function (n) { return 4 * n === 20; }]
  ];
  function tx(v) { return TX0 + (v - LO) / (HI - LO) * TW; }
  function letterScene(ctx) {
    var n = 2, locked = [false, false, false], done = false;
    var out = '<line x1="' + TX0 + '" y1="' + TY + '" x2="' + (TX0 + TW) + '" y2="' + TY + '" stroke="' + LINE + '" stroke-width="6" stroke-linecap="round"/>';
    for (var v = LO; v <= HI; v++) {
      out += '<line x1="' + tx(v) + '" y1="' + (TY - 7) + '" x2="' + tx(v) + '" y2="' + (TY + 7) + '" stroke="' + LINE + '" stroke-width="2"/>'
        + numText(tx(v), TY + 30, 14, MUTED, '', 'middle', String(v));
    }
    out += '<g id="knob" tabindex="0" role="slider" aria-label="הערך של n. חץ ימינה מגדיל ב־1, חץ שמאלה מקטין ב־1, Home ו־End לקצוות" aria-valuemin="0" aria-valuemax="10" aria-valuenow="2" aria-valuetext="2">'
      + '<rect x="-34" y="-34" width="68" height="68" fill="transparent" style="cursor:grab"/>'
      + '<circle r="17" fill="' + MAIN + '" stroke="' + INK + '" stroke-width="2.5" style="pointer-events:none"/>'
      + '<text id="knobTxt" y="5" text-anchor="middle" ' + NUM + ' font-size="14" fill="#ffffff" style="pointer-events:none"></text></g>';
    var rows = [['אילן', 'n'], ['האחות', 'n + 3'], ['האב', '4n']];
    rows.forEach(function (r, i) {
      var y = 122 + i * 26;
      out += hebText(390, y, 15, MUTED, 'end', r[0]) + numText(150, y, 18, INK, 'v' + i, 'middle', '');
    });
    out += hebText(390, 212, 14, MUTED, 'end', 'יעדים (אותו n לכולם)');
    GOALS.forEach(function (g, i) {
      var y = 236 + i * 24;
      out += '<g id="ok' + i + '" display="none"><circle cx="24" cy="' + (y - 5) + '" r="9" fill="' + GOOD + '"/><path d="M19 ' + (y - 5) + ' l4 4 l7 -8" stroke="#ffffff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'
        + hebText(390, y, 15, INK, 'end', g[0], 'gl' + i);
    });
    ctx.draw(out);
    var strip = ctx.extra('<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
      + '<button type="button" dir="ltr" id="nMinus" aria-label="הקטן את n ב־1">\u22121</button>'
      + '<span dir="rtl" style="font:700 13px Heebo,sans-serif;color:' + INK + '">הערך של n</span>'
      + '<button type="button" dir="ltr" id="nPlus" aria-label="הגדל את n ב־1">+1</button></div></div>');
    var knob = ctx.el('knob');
    ctx.register('knob', knob);
    function show() {
      knob.setAttribute('transform', 'translate(' + tx(n) + ' ' + TY + ')');
      knob.setAttribute('aria-valuenow', n);
      knob.setAttribute('aria-valuetext', 'n שווה ' + n + ', האחות בת ' + (n + 3) + ', האב בן ' + (4 * n));
      ctx.el('knobTxt').textContent = n;
      ctx.el('v0').textContent = 'n = ' + n;
      ctx.el('v1').textContent = 'n + 3 = ' + (n + 3);
      ctx.el('v2').textContent = '4n = ' + (4 * n);
      GOALS.forEach(function (g, i) { ctx.el('ok' + i).setAttribute('display', locked[i] ? 'inline' : 'none'); });
      strip.querySelector('#nMinus').disabled = n <= LO;
      strip.querySelector('#nPlus').disabled = n >= HI;
    }
    function check() {
      if (done) return;
      var fresh = -1;
      GOALS.forEach(function (g, i) {
        if (!locked[i] && g[1](n)) { locked[i] = true; if (fresh < 0) fresh = i; }
      });
      show();
      var left = locked.filter(function (v) { return !v; }).length;
      var info = 'כש־' + m('n = ' + n) + ': האחות בת ' + m(String(n + 3)) + ' והאב בן ' + m(String(4 * n)) + '. ';
      if (fresh >= 0) {
        ctx.sfx('correct');
        if (left === 0) {
          done = true;
          ctx.burst(18);
          ctx.note(info + 'כל היעדים הושגו. אות אחת היא מספר אחד בכל מקום בביטוי.', 'good');
          ctx.say('אותה אות, אותו מספר. אילן, אחותו ואביו זזים יחד עם n.', { mood: 'happy', attn: true });
          ctx.solved();
        } else {
          ctx.burst(8);
          ctx.note(info + 'יעד הושג. נשארו עוד ' + left + '.', 'good');
        }
        return;
      }
      ctx.sfx('error');
      ctx.note(info + 'גם ' + m('n + 3') + ' וגם ' + m('4n') + ' משתמשים באותו ' + m('n') + ', לכן הם זזים יחד. הזז את ' + m('n') + ' ליעד: ' + GOALS[locked.indexOf(false)][0] + '.');
    }
    function set(v, final) {
      if (v !== n) { n = v; ctx.sfx('tick'); }
      show();
      if (final) check();
    }
    knob.addEventListener('keydown', function (event) {
      var step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
      if (event.key === 'Home') { event.preventDefault(); set(LO, true); return; }
      if (event.key === 'End') { event.preventDefault(); set(HI, true); return; }
      if (!step) return;
      event.preventDefault();
      set(clamp(n + step, LO, HI), true);
    });
    ctx.drag(knob, {
      start: function () {},
      move: function (px) { set(clamp(Math.round(LO + (px - TX0) / TW * (HI - LO)), LO, HI), false); },
      end: function () { set(n, true); }
    });
    strip.querySelector('#nMinus').addEventListener('click', function () { set(clamp(n - 1, LO, HI), true); });
    strip.querySelector('#nPlus').addEventListener('click', function () { set(clamp(n + 1, LO, HI), true); });
    show();
    ctx.note('אילן בן ' + m('n') + '. אחותו מבוגרת ממנו ב־' + m('3') + ', ואביו גדול ממנו פי ' + m('4') + '. הזז את ' + m('n') + ' בגרירה, בכפתורי ' + m('\u00B11') + ' או בחיצים.');
  }
  /* ---------- steps ---------- */
  var steps = [
    {
      mode: 'intro',
      tA: 'מילים ואותיות',
      sub: 'לומדים לתרגם מילים לביטוי אלגברי, וביטוי חזרה למילים.',
      tip: 'שלום, אני אליהו. אות כמו ' + m('x') + ' מייצגת מספר שעוד לא ידוע. נכתוב בה משפטים בקיצור.',
      emoji: '🔤',
      eq: m('x + 5'),
      note: '"גדול ב־5 מ־' + m('x') + '" נכתב ' + m('x + 5') + '. "פי 5" הוא ' + m('5x') + '. בוא נבדוק את ההבדל.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מילים לביטוי',
      sub: 'בנה ביטוי מבלוקים: בגרירה, בכפתורים או במקלדת.',
      tip: '"ב־" הוא חיבור או חיסור. "פי" הוא כפל. ומספר לפני אות פירושו כפל.',
      cue: 'בנה נכון את שלושת הביטויים',
      cueDone: 'בנית שלושה ביטויים נכונים. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 214],
      alt: 'תיבת ביטוי ריקה ומתחתיה חמישה בלוקים לבחירה: מספרים, אות, פלוס ומינוס',
      nudge: { target: 'tkB0', text: 'הקש על בלוק כדי להוסיף אותו לביטוי.' },
      setup: wordsScene
    },
    {
      mode: 'quiz',
      tA: 'איזה ביטוי מתאר מספר שקטן ב־3 מ־', tM: 'n', tB: '?',
      sub: 'שים לב לסדר: מה מורידים ממה.',
      tip: 'נסה ' + m('n = 10') + '. המספר הקטן ב־3 מ־10 הוא 7.',
      btn: 'המשך ←',
      win: 'נכון. מורידים ' + m('3') + ' מ־' + m('n') + ': ' + m('n \u2212 3') + '. ב־' + m('n = 10') + ' יוצא ' + m('7') + '.',
      wrongSay: 'שים לב לסדר ולפעולה: "קטן ב־" הוא חיסור מ־n.',
      opts: [
        { t: m('3 \u2212 n'), f: 'הסדר הפוך. ' + m('3 \u2212 n') + ' הוא ' + m('3') + ' פחות ' + m('n') + '. ב־' + m('n = 10') + ' יוצא ' + m(MINUS + '7') + ' במקום ' + m('7') + '.' },
        { t: m('n + 3'), f: 'זה גדול ב־' + m('3') + ' מ־' + m('n') + ', חיבור. כאן המספר קטן, ולכן חיסור.' },
        { t: m('n \u2212 3'), c: true, f: m('n \u2212 3') + ' הוא ' + m('n') + ' פחות ' + m('3') + '. ב־' + m('n = 10') + ' יוצא ' + m('7') + '.' },
        { t: m('3n'), f: 'זה פי ' + m('3') + ' מ־' + m('n') + ', כפל. ' + m('3n') + ' אינו קטן מ־' + m('n') + '.' }
      ],
      hints: [
        'נסה מספר: n הוא 10. מהו המספר הקטן ב־3 מ־10?',
        'עשית חיסור. עכשיו שאל: מי מקבל את ההפחתה, 3 או n?',
        'מורידים 3 מתוך n. כותבים קודם את n.'
      ]
    },
    {
      mode: 'scene',
      tA: 'ביטוי למשפט',
      sub: 'התאם לכל ביטוי את המשפט שמתאר אותו: בגרירה, בכפתורים או במקלדת.',
      tip: 'שים לב מה קורה קודם: כפל או חיבור. סוגריים משנים את הסדר.',
      cue: 'התאם את שלושת הביטויים',
      cueDone: 'התאמת את שלושת הביטויים. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 252],
      alt: 'ביטוי אלגברי בתיבה ומתחתיו שלושה כרטיסי משפט לבחירה',
      nudge: { target: 'asg0', text: 'בחר כרטיס שמתאים לביטוי.' },
      setup: readScene
    },
    {
      mode: 'quiz',
      tA: 'איזה משפט מתאים לביטוי ', tM: '2x + 5', tB: '?',
      sub: 'קרא את הביטוי לפי סדר הפעולות.',
      tip: 'כפל מתבצע לפני חיבור, כשאין סוגריים.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('2x') + ' הוא מספר שהוכפל בשתיים, ואחר כך ' + m('+ 5') + '. נסה ' + m('x = 4') + ': ' + m('2 \u00B7 4 + 5 = 13') + '.',
      wrongSay: 'בדוק מה קורה קודם, ומה כופלים.',
      opts: [
        { t: 'מספר שנוסף לו 5 ואחר כך הוכפל בשתיים', f: 'זה ' + m('2(x + 5)') + ': הסדר הפוך, והסוגריים נחוצים.' },
        { t: 'פי 5 מפי 2 ממספר', f: 'זה ' + m('10x') + ': שני כפלים. ב־' + m('2x + 5') + ' יש כפל וחיבור.' },
        { t: 'מספר שהוכפל בשתיים ואחר כך נוסף לו 5', c: true, f: 'כפל בשתיים ואחר כך הוספת 5: ' + m('2x + 5') + '.' },
        { t: 'גדול ב־2 מפי 5 ממספר', f: 'זה ' + m('5x + 2') + ': המספרים 2 ו־5 התחלפו.' }
      ],
      hints: [
        'מה קורה ל־x קודם? ואחר כך?',
        'אין סוגריים, ולכן קודם הכפל ב־2.',
        'בחר את המשפט שבו קודם מכפילים בשתיים.'
      ]
    },
    {
      mode: 'scene',
      tA: 'אותה אות, אותו מספר',
      sub: 'הזז את n וראה שהאחות והאב זזים יחד: בגרירה, בכפתורים או בחיצים.',
      tip: 'n הוא אותו מספר בכל מקום בסיפור. לא מחליפים אות באמצע.',
      cue: 'השג את שלושת היעדים',
      cueDone: 'השגת את שלושת היעדים. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 312],
      alt: 'ציר מספרים מאפס עד עשר עם ידית ל־n, ומתחתיו גילי אילן, אחותו ואביו, ורשימת יעדים',
      nudge: { target: 'knob', text: 'הזז את הידית וראה את שלושת הגילים משתנים.' },
      setup: letterScene
    },
    {
      mode: 'quiz',
      tA: 'אילן בן ', tM: 'n', tB: ' שנים. אביו גדול ממנו פי 4. מהו גיל האב?',
      sub: 'שים לב להבדל בין "פי 4" לבין "ב־4".',
      tip: 'נסה מספר: אילן בן 10.',
      btn: 'המשך ←',
      win: 'נכון. גדול פי ' + m('4') + ' הוא ' + m('4 \u00B7 n') + ', כלומר ' + m('4n') + '. אילן בן ' + m('10') + ' ואביו בן ' + m('40') + '.',
      wrongSay: '"פי" פירושו כפל. "ב־" פירושו חיבור.',
      opts: [
        { t: m('n + 4'), f: 'זה "גדול ב־4". אם אילן בן ' + m('10') + ', האב יהיה בן ' + m('14') + ', לא ' + m('40') + '.' },
        { t: m('n\u2074'), f: m('n\u2074') + ' הוא ' + m('n \u00B7 n \u00B7 n \u00B7 n') + ', n כפול עצמו ארבע פעמים. כאן n מוכפל ב־' + m('4') + '.' },
        { t: m('n \u00F7 4'), f: 'חילקת, כלומר האב היה קטן פי ' + m('4') + '. כשהוא גדול פי ' + m('4') + ' כופלים.' },
        { t: m('4n'), c: true, f: 'ארבע פעמים הגיל ' + m('n') + ': ' + m('4n') + '.' }
      ],
      hints: [
        'נסה מספר: אילן בן 10. כמה שנים יש לאב?',
        'מה עשית עם 10 כדי לקבל את גיל האב? עשה אותו דבר עם n.',
        'כפלת ב־4. כותבים את המספר לפני האות.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'חולצה עולה ', tM: 'x', tB: ' שקלים. קונים 3 חולצות ומשלמים 5 שקלים משלוח. איזה ביטוי נכון?',
      sub: 'שלוש חולצות, ומשלוח אחד.',
      tip: 'בדוק עם ' + m('x = 20') + ': שלוש חולצות הן 60 שקלים.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('3x') + ' הוא מחיר שלוש החולצות, ו־' + m('+ 5') + ' משלוח אחד. ב־' + m('x = 20') + ' יוצא ' + m('3 \u00B7 20 + 5 = 65') + '.',
      wrongSay: 'שלוש חולצות הן ' + m('3x') + '. המשלוח משלמים פעם אחת.',
      opts: [
        { t: m('3(x + 5)'), f: 'כך משלמים משלוח על כל חולצה. ב־' + m('x = 20') + ' יוצא ' + m('75') + ' ולא ' + m('65') + '.' },
        { t: m('3x + 5'), c: true, f: 'בדיקה: ב־' + m('x = 20') + ': ' + m('3 \u00B7 20 + 5 = 65') + '.' },
        { t: m('x + 15'), f: 'זה חולצה אחת ועוד ' + m('15') + ' שקלים. ב־' + m('x = 20') + ' יוצא ' + m('35') + ', וצריך שלוש חולצות: ' + m('3x') + '.' },
        { t: m('3 + x + 5'), f: 'שלוש חולצות הן ' + m('3x') + ', לא ' + m('3 + x') + '. ב־' + m('x = 20') + ' יוצא ' + m('28') + '.' }
      ],
      hints: [
        'נסה x = 20. כמה עולות שלוש חולצות?',
        'שלוש חולצות הן 3 פעמים x. ומה עם המשלוח?',
        'המשלוח משלמים פעם אחת, אחרי הכפל.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'n מספר שלם. איזה ביטוי מייצג מספר זוגי?',
      sub: 'מספר זוגי הוא פי שניים ממספר שלם.',
      tip: 'נסה ' + m('n = 3') + ' בכל ביטוי.',
      btn: 'לסיכום ←',
      win: 'נכון. ' + m('2n') + ' הוא תמיד פי שניים ממספר שלם, לכן זוגי. ב־' + m('n = 3') + ' יוצא ' + m('6') + '.',
      wrongSay: 'נסה n = 3 וראה אם התוצאה זוגית.',
      opts: [
        { t: m('n + 2'), f: 'ב־' + m('n = 3') + ' יוצא ' + m('5') + ', אי־זוגי.' },
        { t: m('2n + 1'), f: 'זה תמיד אי־זוגי: ב־' + m('n = 3') + ' יוצא ' + m('7') + '.' },
        { t: m('n\u00B2'), f: 'ב־' + m('n = 3') + ' יוצא ' + m('9') + ', אי־זוגי.' },
        { t: m('2n'), c: true, f: 'פי שניים ממספר שלם הוא תמיד זוגי.' }
      ],
      hints: [
        'מספר זוגי מתחלק ב־2. איך נראה מספר שהוא פי 2 ממשהו?',
        'נסה n = 3 בכל ביטוי ובדוק אם יוצא מספר זוגי.',
        'חפש ביטוי שהוא 2 כפול n.'
      ]
    },
    {
      mode: 'finish',
      tA: 'שפה אלגברית',
      sub: 'תרגמת מילים לביטויים וביטויים למילים.',
      tip: 'כל הכבוד. עכשיו אתה יודע לקרוא ולכתוב ביטויים אלגבריים.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'הכלל שלקחת איתך:',
      formula: 'אות מייצגת מספר, ואותה אות היא אותו מספר בכל מקום. "ב־" הוא חיבור או חיסור, "פי" הוא כפל: ' + m('x + 5 \u2260 5x') + ' ו־' + m('n \u2212 3 \u2260 3 \u2212 n')
    }
  ];
  window.NoamGame.boot({
    slug: 'safa-algebrait-grade7',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'סדר בחיסור', math: 'n \u2212 3 \u2260 3 \u2212 n' },
      { step: 4, name: 'ביטוי למשפט', math: '2x + 5' },
      { step: 6, name: 'פי מול ב־', math: '4n \u2260 n + 4' },
      { step: 7, name: 'מידול קנייה', math: '3x + 5' },
      { step: 8, name: 'ביטוי למספר זוגי', math: '2n' }
    ]
  });
}());
