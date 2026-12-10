/**
 * גישור ותיקון פערים (כיתה ח׳) — בלש הטעויות.
 *
 * ארבע תחנות, ובכל אחת טעות נפוצה שמתגלה ולא רק תשובה:
 * סימן בחיסור, חילוק במקדם שלילי, מינוס לפני סוגריים, ושברים על ציר.
 * כל אינטראקציה עובדת בגרירה, בכפתורי מסך ובמקלדת.
 */
(function () {
  'use strict';
  var NG = window.NoamGame;
  var P = NG.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', BAD = '#c2410c', GOOD = '#1d7a46';
  var FONT = 'Secular One, sans-serif';
  var W = 402;

  /** Real minus sign for everything the reader sees. */
  function N(s) { return String(s).replace(/-/g, '\u2212'); }
  /** Isolated mathematics with a real minus. */
  function M(s) { return NG.m(N(s)); }
  /** LTR SVG text. */
  function T(x, y, str, size, fill, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill
      + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-family="' + FONT + '">' + N(str) + '</text>';
  }
  /** Hebrew SVG text. */
  function HT(x, y, str, size, fill, anchor, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill
      + '" text-anchor="' + (anchor || 'middle') + '" font-family="Heebo, sans-serif" font-weight="700">' + str + '</text>';
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  /** Arrow keys and Home/End for a slider-like SVG group. */
  function keyMove(el, get, set, lo, hi, enter) {
    el.addEventListener('keydown', function (e) {
      var k = e.key, d = 0;
      if (k === 'ArrowRight' || k === 'ArrowUp') d = 1;
      else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -1;
      else if (k === 'Home') { e.preventDefault(); set(lo); return; }
      else if (k === 'End') { e.preventDefault(); set(hi); return; }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); enter(); return; }
      else return;
      e.preventDefault();
      set(clamp(get() + d, lo, hi));
    });
  }
  var FOCUS = '<style>.hd:focus{outline:none}.hd:focus-visible circle.rg{stroke:' + INK + ';stroke-width:4}</style>';
  function handle(id, label, lo, hi, now, x, y, txt) {
    return '<g id="' + id + '" class="hd" tabindex="0" role="slider" aria-valuemin="' + lo + '" aria-valuemax="' + hi
      + '" aria-valuenow="' + now + '" aria-label="' + label + '" style="cursor:ew-resize">'
      + '<circle id="' + id + 'H" cx="' + x + '" cy="' + y + '" r="29" fill="transparent"/>'
      + '<circle id="' + id + 'C" class="rg" cx="' + x + '" cy="' + y + '" r="14" fill="' + MAIN + '" stroke="#fff" stroke-width="2"/>'
      + T(x, y + 5, txt, 13, '#fff', 'middle', id + 'T') + '</g>';
  }

  /* ---------- scene 1: signs on the number line ---------- */
  var A0 = 201, AU = 17.5, AY = 140;
  function nx(v) { return A0 + AU * v; }
  function signScene(ctx) {
    var cur = -7, done = false;
    var s = FOCUS + '<line x1="20" y1="' + AY + '" x2="382" y2="' + AY + '" stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round"/>';
    var v;
    for (v = -10; v <= 10; v++) {
      s += '<line x1="' + nx(v) + '" y1="' + (AY - 5) + '" x2="' + nx(v) + '" y2="' + (AY + 5) + '" stroke="' + INK + '" stroke-width="' + (v === 0 ? 2.5 : 1.2) + '"/>';
      if (v % 2 === 0) s += T(nx(v), AY + 28, String(v), 11, MAIN, 'middle');
    }
    s += '<circle cx="' + nx(-7) + '" cy="' + AY + '" r="17" fill="none" stroke="' + WARM + '" stroke-width="2.5" stroke-dasharray="4 3"/>';
    s += HT(nx(-7), AY + 52, 'התחלה', 12, WARM, 'middle');
    s += '<path id="arc" d="M0 0" fill="none" stroke="' + GOOD + '" stroke-width="4" stroke-linecap="round" opacity="0"/>';
    s += T(A0, 50, '', 22, GOOD, 'middle', 'steps');
    s += handle('pm', 'הסמן על ציר המספרים. מזיזים בגרירה, בכפתורי מינוס אחד ופלוס אחד או בחיצים', -10, 10, cur, nx(cur), AY, String(cur));
    ctx.draw(s);
    function render() {
      var x = nx(cur), x0 = nx(-7), d = cur + 7;
      var arc = ctx.el('arc');
      arc.setAttribute('d', 'M ' + x0 + ' ' + AY + ' Q ' + ((x0 + x) / 2) + ' ' + (AY - 30 - Math.abs(d) * 6) + ' ' + x + ' ' + AY);
      arc.setAttribute('stroke', d >= 0 ? GOOD : BAD);
      arc.setAttribute('opacity', d === 0 ? '0' : '1');
      ['pmH', 'pmC'].forEach(function (id) { ctx.el(id).setAttribute('cx', x); });
      ctx.el('pmT').setAttribute('x', x); ctx.el('pmT').textContent = N(String(cur));
      ctx.el('pm').setAttribute('aria-valuenow', cur);
      var st = ctx.el('steps');
      st.textContent = d === 0 ? '' : N((d > 0 ? '+' : '-') + Math.abs(d));
      st.setAttribute('fill', d >= 0 ? GOOD : BAD);
      ctx.caption(M('-7 - (-3)'));
      ctx.note('הסמן על ' + M(String(cur)) + '. ' + (d === 0 ? 'עוד לא זזת מההתחלה.' : 'זזת ' + Math.abs(d) + (d > 0 ? ' צעדים ימינה' : ' צעדים שמאלה') + ' מ־' + M('-7') + '.'), done ? 'good' : null);
    }
    function setCur(n) { n = clamp(n, -10, 10); if (n !== cur) { cur = n; ctx.sfx('tick'); render(); } }
    function check() {
      if (cur === -4) {
        if (!done) {
          done = true; ctx.sfx('correct'); ctx.burst(16);
          ctx.note('נכון. מחסרים ' + M('-3') + ', ולכן הולכים שלושה צעדים ימינה: ' + M('-7 + 3 = -4') + '.', 'good');
          ctx.say('מינוס על מינוס הופך כיוון. זו הסיבה שמקבלים ' + M('-4') + '.', { mood: 'happy', attn: true });
          ctx.solved();
        }
        return;
      }
      ctx.sfx('error');
      if (cur === -7) ctx.note('עוד לא זזת. מחסרים מספר שלילי, ולכן הכיוון הוא ימינה.', 'bad');
      else if (cur < -7) ctx.note('הלכת שמאלה, כאילו מחסרים ' + M('3') + '. אבל מחסרים ' + M('-3') + ', והכיוון מתהפך.', 'bad');
      else ctx.note('הכיוון נכון, אבל המספר ' + M('-3') + ' אומר שלושה צעדים בדיוק. ספור שוב.', 'bad');
    }
    ctx.drag(ctx.el('pm'), { move: function (x) { setCur(Math.round((x - A0) / AU)); } });
    keyMove(ctx.el('pm'), function () { return cur; }, setCur, -10, 10, check);
    ctx.button(M('-1'), function () { setCur(cur - 1); }, { ghost: true, target: 'm1' });
    ctx.button(M('+1'), function () { setCur(cur + 1); }, { ghost: true, target: 'p1' });
    ctx.button('בדוק', check, { target: 'chk1' });
    ctx.register('pm', ctx.el('pm'));
    render();
  }

  /* ---------- scene 2: equation with a negative coefficient ---------- */
  function eqScene(ctx) {
    var lines = [{ e: '-4x + 7 = 19', n: 'המשוואה' }], stage = 0, done = false;
    function paint() {
      var s = '', i;
      for (i = 0; i < lines.length; i++) {
        var y = 44 + i * 56;
        s += T(A0, y, lines[i].e, i === 3 ? 18 : 24, i === lines.length - 1 && done ? GOOD : INK, 'middle');
        s += HT(A0, y + 20, lines[i].n, 12, MAIN, 'middle');
      }
      ctx.draw(s);
      ctx.caption(M(lines[lines.length - 1].e.split('=')[0].trim() + ' = ' + lines[lines.length - 1].e.split('=').pop().trim()));
    }
    function bad(txt) { ctx.sfx('error'); ctx.note(txt, 'bad'); }
    function step(e, n, txt) {
      lines.push({ e: e, n: n }); stage++; ctx.sfx('correct'); paint(); ctx.note(txt);
    }
    function op(k) {
      if (done) return;
      if (stage === 0) {
        if (k === 'm7') step('-4x = 12', 'מחסרים 7 משני האגפים', 'נכון. ' + M('19 - 7 = 12') + ', והאיבר עם x נשאר לבדו. עכשיו מחלקים במקדם של x.');
        else if (k === 'p7') bad('הוספת ' + M('7') + ' ומקבלים ' + M('-4x = 26') + '. כדי לבטל ' + M('+7') + ' מחסרים ' + M('7') + '.');
        else if (k === 'dn') bad('אפשר לחלק גם עכשיו, אבל צריך לחלק את כל האיברים כולל ' + M('7') + ', וזה מסבך. קודם מבודדים את האיבר עם x.');
        else bad('המקדם של x הוא ' + M('-4') + ', לא ' + M('4') + '. וגם ה־' + M('7') + ' עדיין שם, אז קודם מחסרים אותו.');
      } else if (stage === 1) {
        if (k === 'dn') step('x = -3', 'מחלקים ב־(−4) משני האגפים', 'נכון. ' + M('12 ÷ (-4) = -3') + '. מספר חיובי חלקי שלילי נותן שלילי. נשארה בדיקה בהצבה.');
        else if (k === 'dd') bad('חילקת ב־' + M('4') + ': ' + M('-4x ÷ 4 = -x') + ', ולכן ' + M('-x = 3') + ' ולא ' + M('x = 3') + '. כדי לקבל ' + M('x') + ' מחלקים ב־' + M('(-4)') + '.');
        else bad('את ה־' + M('7') + ' כבר ביטלת. עכשיו צריך להיפטר מהמקדם ' + M('-4') + '.');
      } else if (k === 'sub') {
        done = true;
        lines.push({ e: '-4·(-3) + 7 = 12 + 7 = 19', n: 'הצבה: יוצא 19, אז הפתרון נכון' });
        paint(); ctx.sfx('correct'); ctx.burst(16);
        ctx.note('הצבה ' + M('x = -3') + ' נותנת ' + M('19') + ', כמו באגף ימין. הפתרון נכון.', 'good');
        ctx.say('חילקנו ב־' + M('(-4)') + ' ולכן הסימן התהפך. ההצבה אישרה.', { mood: 'happy', attn: true });
        ctx.solved();
      } else bad('עוד לא מצאת את ' + M('x') + '. פתור קודם עד ' + M('x = -3') + ', ואז הצב.');
    }
    function reset() { lines = [{ e: '-4x + 7 = 19', n: 'המשוואה' }]; stage = 0; done = false; paint(); ctx.note('מתחילים מחדש. בחר פעולה לשני האגפים.'); }
    ctx.button(M('-7'), function () { op('m7'); }, { target: 'o1' });
    ctx.button(M('+7'), function () { op('p7'); });
    ctx.button(M('÷(-4)'), function () { op('dn'); });
    ctx.button(M('÷4'), function () { op('dd'); });
    ctx.button('בדיקה בהצבה', function () { op('sub'); }, { target: 'sub' });
    ctx.button('התחל מחדש', reset, { ghost: true });
    paint();
    ctx.note('בחר פעולה שעושים לשני האגפים. כשנגיע ל־' + M('x = -3') + ' נבדוק בהצבה.');
  }

  /* ---------- scene 3: the expression detective ---------- */
  function detectScene(ctx) {
    var rows = ['3(2x - 5) - (x - 4)', '6x - 15 - x - 4', '(6x - x) + (-15 - 4)', '5x - 19'];
    var names = ['התרגיל', 'שורה 2', 'שורה 3', 'שורה 4'];
    var found = false, fixed = false, sel = -1;
    var btns = [];
    function paint() {
      var s = '', i;
      for (i = 0; i < 4; i++) {
        var y = 40 + i * 52, mark = i === sel, col = fixed && i > 0 ? GOOD : (found && i === 1 ? BAD : INK);
        s += '<rect x="14" y="' + (y - 28) + '" width="374" height="42" rx="8" fill="' + (mark ? '#fdeee4' : SOFT) + '" stroke="' + (mark ? BAD : LINE) + '" stroke-width="2"/>';
        s += T(A0, y, rows[i], 20, col, 'middle');
        s += HT(380, y - 12, names[i], 11, MAIN, 'end');
      }
      ctx.draw(s);
    }
    function clearBtns() { btns.forEach(function (b) { b.remove(); }); btns = []; }
    function pickRow(i) {
      sel = i; paint();
      if (i === 1) {
        found = true; ctx.sfx('correct');
        paint();
        ctx.note('מצאת. בשורה 2 הוכפלו נכון ' + M('3(2x - 5) = 6x - 15') + ', אבל ' + M('-(x - 4)') + ' צריך להפוך את שני האיברים. איך נכתב נכון?', 'good');
        clearBtns();
        [['6x - 15 - x + 4', true], ['6x - 5 - x + 4', false], ['6x - 15 + x + 4', false]].forEach(function (o) {
          btns.push(ctx.button(M(o[0]), function () { fix(o[0], o[1]); }));
        });
      } else if (i === 0) { ctx.sfx('error'); ctx.note('זה התרגיל עצמו, ואין בו טעות. הטעות נמצאת באחת השורות שאחריו.', 'bad'); }
      else { ctx.sfx('error'); ctx.note('שורה ' + (i + 1) + ' נובעת נכון מהשורה שלפניה. הטעות התחילה קודם, חפש שורה אחת אחורה.', 'bad'); }
    }
    function fix(e, ok) {
      if (!ok) {
        ctx.sfx('error');
        if (e.indexOf('-5') > 0) ctx.note('כפלת ' + M('3·2x') + ' אבל לא כפלת את ' + M('-5') + '. גם ' + M('3·(-5) = -15') + '.', 'bad');
        else ctx.note('הסימן של ' + M('x') + ' התהפך לפלוס. מינוס לפני סוגריים הופך את שני האיברים, וגם ' + M('-x') + ' נשאר מינוס.', 'bad');
        return;
      }
      rows = ['3(2x - 5) - (x - 4)', '6x - 15 - x + 4', '(6x - x) + (-15 + 4)', '5x - 11'];
      fixed = true; found = false; sel = -1; paint(); clearBtns();
      ctx.sfx('correct'); ctx.burst(16);
      ctx.note('נכון. ' + M('-(x - 4) = -x + 4') + ', ולכן התוצאה ' + M('5x - 11') + ' ולא ' + M('5x - 19') + '.', 'good');
      ctx.say('מינוס לפני סוגריים חל על כל האיברים בתוכם.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    names.forEach(function (n, i) { btns.push(ctx.button(n, function () { pickRow(i); }, { target: 'row' + i })); });
    paint();
    ctx.note('בשורות הפישוט יש טעות אחת. בחר שורה בכפתורים (או Tab ו־Enter) כדי לסמן אותה.');
  }

  /* ---------- scene 4: fractions on the number line ---------- */
  var QX0 = 201, QU = 20, QY = 150;
  function qx(n) { return QX0 + QU * n; }
  var GL = ['', '\u00BC', '\u00BD', '\u00BE'];
  function qstr(n) {
    if (n === 0) return '0';
    var a = Math.abs(n), w = Math.floor(a / 4), r = a % 4;
    return N((n < 0 ? '-' : '') + (w ? w : '') + GL[r]);
  }
  function qWords(n) {
    if (n === 0) return 'אפס';
    var a = Math.abs(n), w = Math.floor(a / 4), r = a % 4, t = n < 0 ? 'מינוס ' : '';
    if (w) t += w === 1 ? 'אחד' : 'שניים';
    if (w && r) t += ' ו';
    if (r) t += ['', 'רבע', 'חצי', 'שלושה רבעים'][r];
    return t;
  }
  /** A stacked fraction drawn without a slash. */
  function FR(x, num, den, col) {
    return T(x, 72, num, 20, col, 'middle') + '<line x1="' + (x - 17) + '" y1="79" x2="' + (x + 17) + '" y2="79" stroke="' + col + '" stroke-width="2"/>' + T(x, 100, den, 20, col, 'middle');
  }
  function fracScene(ctx) {
    var cur = 2, done = false, v;
    var s = FOCUS + '<line x1="30" y1="' + QY + '" x2="372" y2="' + QY + '" stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round"/>';
    for (v = -8; v <= 8; v++) {
      s += '<line x1="' + qx(v) + '" y1="' + (QY - (v % 4 === 0 ? 8 : 5)) + '" x2="' + qx(v) + '" y2="' + (QY + (v % 4 === 0 ? 8 : 5)) + '" stroke="' + INK + '" stroke-width="' + (v === 0 ? 2.5 : 1.2) + '"/>';
      if (v % 4 === 0) s += T(qx(v), QY + 30, String(v / 4), 12, MAIN, 'middle');
    }
    s += T(qx(2), QY + 48, '\u00BD', 14, WARM, 'middle');
    s += '<g id="calc" opacity="0">' + FR(120, '2', '4', MAIN) + T(160, 92, '-', 22, INK, 'middle') + FR(200, '3', '4', MAIN)
      + T(240, 92, '=', 22, INK, 'middle') + FR(282, '-1', '4', GOOD) + '</g>';
    s += HT(A0, 36, 'חצי פחות שלושה רבעים', 14, MAIN, 'middle');
    s += handle('qm', 'הסמן על ציר השברים. מזיזים רבע אחד בגרירה, בכפתורי רבע שמאלה וימינה או בחיצים', -8, 8, cur, qx(cur), QY, qstr(cur));
    ctx.draw(s);
    function render() {
      ['qmH', 'qmC'].forEach(function (id) { ctx.el(id).setAttribute('cx', qx(cur)); });
      ctx.el('qmT').setAttribute('x', qx(cur)); ctx.el('qmT').textContent = qstr(cur);
      ctx.el('qm').setAttribute('aria-valuenow', cur);
      ctx.el('qm').setAttribute('aria-valuetext', qWords(cur));
      ctx.caption('הסמן על ' + M(qstr(cur)));
      ctx.note('הסמן על ' + qWords(cur) + '. כל צעד הוא רבע אחד, וחצי הוא שני רבעים.', done ? 'good' : null);
    }
    function setCur(n) { n = clamp(n, -8, 8); if (n !== cur) { cur = n; ctx.sfx('tick'); render(); } }
    function check() {
      if (cur === -1) {
        if (!done) {
          done = true; ctx.el('calc').setAttribute('opacity', '1'); ctx.sfx('correct'); ctx.burst(16);
          ctx.note('נכון. במכנה משותף של ארבע: שני רבעים פחות שלושה רבעים הם מינוס רבע. המכנה נשאר ארבע.', 'good');
          ctx.say('מחסרים רק את המונים, והמכנה המשותף נשאר.', { mood: 'happy', attn: true });
          ctx.solved();
        }
        return;
      }
      ctx.sfx('error');
      if (cur === 2) ctx.note('עוד לא זזת. מחסרים שלושה רבעים, כלומר שלושה צעדים של רבע שמאלה מהחצי.', 'bad');
      else if (cur > 2) ctx.note('הלכת ימינה. חיסור הולך שמאלה.', 'bad');
      else if (cur < -1) ctx.note('זזת יותר מדי. שלושה צעדים של רבע שמאלה מהחצי, ולא יותר.', 'bad');
      else ctx.note('הכיוון נכון, אבל עוד לא הגעת. ספור שלושה רבעים שמאלה מהחצי.', 'bad');
    }
    ctx.drag(ctx.el('qm'), { move: function (x) { setCur(Math.round((x - QX0) / QU)); } });
    keyMove(ctx.el('qm'), function () { return cur; }, setCur, -8, 8, check);
    ctx.button('רבע שמאלה', function () { setCur(cur - 1); }, { ghost: true, target: 'ql' });
    ctx.button('רבע ימינה', function () { setCur(cur + 1); }, { ghost: true, target: 'qr' });
    ctx.button('בדוק', check, { target: 'chk4' });
    ctx.register('qm', ctx.el('qm'));
    render();
  }

  /* ---------- steps ---------- */
  var steps = [
    {
      mode: 'intro', tA: 'בלש הטעויות', tM: N('-9 + 14'), tB: ' = 5',
      sub: 'ארבע תחנות, ובכל אחת טעות נפוצה שצריך לגלות ולתקן. נתחיל מדוגמה פתורה.',
      tip: 'שלום, אני אליהו. נחפש יחד טעויות בארבע תחנות: סימנים, משוואה, סוגריים ושברים.',
      emoji: '🕵️', eq: M('-9 + 14 = 5'),
      note: 'מתחילים ב־' + M('-9') + ' והולכים 14 צעדים ימינה. עוברים את האפס ומגיעים ל־' + M('5') + '. ארבע תחנות מייצגות אינן מחליפות דפי עבודה.',
      cue: 'לחץ כדי להתחיל', btn: 'לתחנה הראשונה ←'
    },
    {
      mode: 'scene', tA: 'תחנה 1: סימנים',
      sub: 'התרגיל הוא ' + M('-7 - (-3)') + '. הזז את הסמן בגרירה, בכפתורי המינוס והפלוס או בחיצי המקלדת, ולחץ "בדוק" (או Enter).',
      tip: 'התחל ב־' + M('-7') + '. מחסרים מספר שלילי, אז חשוב לאיזה כיוון הולכים.',
      cue: 'הבא את הסמן לתוצאה ובדוק', cueDone: 'נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 220], alt: 'ציר מספרים אופקי מ־מינוס עשר עד עשר עם סמן שמתחיל במינוס שבע',
      nudge: { target: 'p1', text: 'לחץ על כפתור הפלוס אחד, או גרור את הסמן.' },
      setup: signScene
    },
    {
      mode: 'quiz', tA: 'כמה זה ', tM: N('-7 - (-3)'), tB: '?',
      sub: 'התחל ב־' + M('-7') + '. מה עושה חיסור של מספר שלילי?',
      tip: 'חיסור של ' + M('-3') + ' הוא הפוך מחיסור של ' + M('3') + '.',
      btn: 'המשך ←', win: 'נכון. מינוס על מינוס הופך לפלוס, ולכן הולכים ימינה.',
      wrongSay: 'חפש את הצעד השגוי: מה קורה לסימן של ' + M('-3') + '?',
      opts: [
        { t: N('-4'), c: true, f: M('-7 - (-3) = -7 + 3 = -4') + '. שלושה צעדים ימינה.' },
        { t: N('-10'), f: 'חיסרת ' + M('3') + ' במקום לחסר את ' + M('-3') + '. זה ' + M('-7 - 3') + '.' },
        { t: '10', f: 'התעלמת משני הסימנים. ' + M('-7') + ' הוא שלילי, והחיסור משנה כיוון.' },
        { t: '4', f: 'הסימן של ' + M('-7') + ' אבד. התחלה ב־' + M('-7') + ' לא יכולה לתת ' + M('4') + ' אחרי שלושה צעדים.' }
      ],
      hints: ['איך אפשר לכתוב ' + M('-7 - (-3)') + ' כחיבור?', 'מינוס ומינוס נותנים פלוס: ' + M('-7 + 3') + '.']
    },
    {
      mode: 'scene', tA: 'תחנה 2: מקדם שלילי',
      sub: 'פתור ' + M('-4x + 7 = 19') + ' בשלבים. בחר פעולה לשני האגפים בכפתורים או במקלדת (Tab ו־Enter). פעולה שגויה מקבלת הסבר ולא מקדמת.',
      tip: 'קודם מבודדים את האיבר עם x, ואחר כך מחלקים במקדם שלו, כולל הסימן.',
      cue: 'פתור והצב כדי לבדוק', cueDone: 'הפתרון נבדק. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 250], alt: 'משוואה מינוס ארבע x ועוד שבע שווה תשע עשרה, והשלבים של פתרונה',
      nudge: { target: 'o1', text: 'התחל בפעולה מינוס שבע לשני האגפים.' },
      setup: eqScene
    },
    {
      mode: 'quiz', tA: 'פתרו ', tM: N('-4x + 7 = 19'), tB: '.',
      sub: 'שים לב לסימן כשמחלקים במקדם של x.',
      tip: 'אחרי שמחסרים 7 מקבלים ' + M('-4x = 12') + '. במה מחלקים?',
      btn: 'המשך ←', win: 'נכון. חילקנו ב־' + M('-4') + ' והסימן התהפך.',
      wrongSay: 'בדוק בהצבה: ' + M('-4·x + 7') + ' צריך להיות ' + M('19') + '.',
      opts: [
        { t: N('x = -3'), c: true, f: M('-4x = 12') + ' ולכן ' + M('x = 12 ÷ (-4) = -3') + '. הצבה: ' + M('-4·(-3) + 7 = 19') + '.' },
        { t: 'x = 3', f: 'חילקת ב־' + M('4') + ' ולא ב־' + M('(-4)') + '. הצבה: ' + M('-4·3 + 7 = -5') + ', לא ' + M('19') + '.' },
        { t: N('x = -6.5'), f: 'הוספת ' + M('7') + ' במקום לחסר: ' + M('-4x = 26') + '. הפעולה ההפוכה של ' + M('+7') + ' היא ' + M('-7') + '.' },
        { t: N('x = -\u2153'), f: 'הפכת את החילוק ' + M('12 ÷ 4') + ' והסימן. מחלקים את ' + M('12') + ' במקדם, לא את המקדם ב־' + M('12') + '.' }
      ],
      hints: ['קודם מחסרים ' + M('7') + ' משני האגפים.', M('-4x = 12') + '. כמה זה ' + M('12 ÷ (-4)') + '?']
    },
    {
      mode: 'scene', tA: 'תחנה 3: בלש הביטויים',
      sub: 'פישוט ' + M('3(2x - 5) - (x - 4)') + ' בארבע שורות, ואחת מהן שגויה. סמן אותה בכפתורי השורות (או Tab ו־Enter), ואז בחר את התיקון.',
      tip: 'חפש את השורה הראשונה שבה משהו השתבש. שורות אחריה עלולות להיראות תקינות.',
      cue: 'סמן את השורה השגויה ותקן', cueDone: 'תיקנת. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 230], alt: 'ארבע שורות של פישוט ביטוי אלגברי, ואחת מהן שגויה',
      nudge: { target: 'row1', text: 'בדוק איך נפתח המינוס שלפני הסוגריים השניים.' },
      setup: detectScene
    },
    {
      mode: 'quiz', tA: 'פשטו ', tM: N('3(2x - 5) - (x - 4)'), tB: '.',
      sub: 'פתחו את הסוגריים ואספו איברים דומים.',
      tip: 'מינוס לפני סוגריים הופך את כל האיברים בתוכם.',
      btn: 'המשך ←', win: 'נכון. ' + M('6x - 15 - x + 4 = 5x - 11') + '.',
      wrongSay: 'פתח כל סוגריים בנפרד, ואז אסוף את האיברים עם x ואת המספרים.',
      opts: [
        { t: N('5x - 11'), c: true, f: M('6x - x = 5x') + ' ו־' + M('-15 + 4 = -11') + '.' },
        { t: N('5x - 19'), f: 'השארת ' + M('-4') + ' במקום להפוך אותו. ' + M('-(-4) = +4') + ', לא ' + M('-4') + '.' },
        { t: N('5x - 1'), f: 'כפלת ' + M('3·2x') + ' אבל ' + M('3·(-5)') + ' יצא ' + M('-5') + ' במקום ' + M('-15') + '.' },
        { t: N('7x - 11'), f: 'טעות סימן ב־' + M('x') + ': ' + M('-(x)') + ' הוא ' + M('-x') + ', ולכן ' + M('6x - x') + ' ולא ' + M('6x + x') + '.' }
      ],
      hints: ['כמה זה ' + M('3(2x - 5)') + '? ופתח גם את ' + M('-(x - 4)') + '.', M('6x - 15 - x + 4') + '. אסוף x ואחר כך מספרים.']
    },
    {
      mode: 'scene', tA: 'תחנה 4: שברים',
      sub: 'חצי פחות שלושה רבעים. הזז את הסמן ברבעים בגרירה, בכפתורי רבע שמאלה וימינה או בחיצים, ולחץ "בדוק" (או Enter).',
      tip: 'חצי הוא שני רבעים. חסר ממנו שלושה רבעים והסתכל לאן הגעת.',
      cue: 'הגע לתוצאה ובדוק', cueDone: 'נכון. אפשר להמשיך ←', btn: 'המשך ←',
      aspect: [W, 215], alt: 'ציר מספרים עם רבעים מ־מינוס שניים עד שניים וסמן שמתחיל בחצי',
      nudge: { target: 'ql', text: 'לחץ על רבע שמאלה, או גרור את הסמן.' },
      setup: fracScene
    },
    {
      mode: 'quiz', tA: 'כמה זה חצי פחות שלושה רבעים?',
      sub: 'במכנה משותף של ארבע, מחסרים את המונים ומשאירים את המכנה.',
      tip: 'כתוב חצי כשני רבעים, וחסר שלושה רבעים.',
      btn: 'לסיכום ←', win: 'נכון. שני רבעים פחות שלושה רבעים הם מינוס רבע.',
      wrongSay: 'כתוב את שני השברים עם אותו מכנה, ורק אז חסר.',
      opts: [
        { t: N('-\u00BC'), c: true, f: 'שני רבעים פחות שלושה רבעים: ' + M('2 - 3 = -1') + ' רבעים, כלומר מינוס רבע.' },
        { t: N('-\u2153'), f: 'חיסרת מונים ומכנים בנפרד. במכנה משותף המכנה נשאר ארבע.' },
        { t: '\u00BC', f: 'הסימן אבד. מחסרים מספר גדול מהחצי, ולכן התוצאה מתחת לאפס.' },
        { t: N('-1\u00BC'), f: 'חיברת ' + M('2 + 3') + ' במונים. כאן מחסרים, ולכן ' + M('2 - 3') + '.' }
      ],
      hints: ['חצי הוא שני רבעים.', M('2 - 3') + ' רבעים. כמה זה?']
    },
    {
      mode: 'finish', tA: 'סיימת את הבלשות',
      sub: 'סימן, שלב, בדיקה. ארבע תחנות מייצגות אינן כיסוי מלא, והטבלה מראה איפה כדאי להמשיך לתרגל.',
      tip: 'כל הכבוד. בכל תרגיל בדוק את הסימן, את השלב ובהצבה.',
      cue: 'אפשר לשחק שוב', btn: 'שחק שוב ↻',
      finalLead: 'כלל הבלש: סימן, שלב, בדיקה. למשל:',
      formula: M('-4x = 12  →  x = -3')
    }
  ];

  window.NoamGame.boot({
    slug: 'gap-bridging-review-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'סימן בחיסור של שלילי', math: N('-7 - (-3)') },
      { step: 4, name: 'חילוק במקדם שלילי', math: N('-4x + 7 = 19') },
      { step: 6, name: 'מינוס לפני סוגריים', math: N('3(2x - 5) - (x - 4)') },
      { step: 8, name: 'חיסור שברים', math: '\u00BD - \u00BE' }
    ],
    bonus: {
      label: 'מחולל הטעויות 🔎',
      closeLabel: 'סגור את המחולל',
      hint: 'קבל תרגיל עם פתרון שגוי, מצא את הטעות ולחץ "גלה את הטעות".',
      setup: function (box, ctx) {
        var item = null, open = false;
        var FR4 = [['\u00BD', '\u00BE', '-\u00BC', '\u00BC'], ['\u00BC', '\u00BE', '-\u00BD', '\u00BD'], ['\u00BC', '\u00BD', '-\u00BC', '\u00BC']];
        box.innerHTML = '<div class="bTitle">מחולל הטעויות</div>'
          + '<div class="bSub">הנה פתרון עם טעות. נסה לגלות איפה, ואז לחץ.</div>'
          + '<div class="bChip" data-ex dir="ltr"></div>'
          + '<div class="bForms" data-sol dir="ltr" hidden></div>'
          + '<div class="bSub" data-why hidden></div>'
          + '<button type="button" class="bDice" data-roll>🎲 תרגיל חדש</button>'
          + '<button type="button" class="bDice" data-show>גלה את הטעות</button>';
        var chip = box.querySelector('[data-ex]'), sol = box.querySelector('[data-sol]'), why = box.querySelector('[data-why]');
        function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function make() {
          var k = rnd(0, 2), a, b, x, f;
          if (k === 0) {
            a = -rnd(1, 9); b = rnd(2, 9);
            item = { q: N(a + ' - (-' + b + ')'), bad: N(String(a - b)), good: N(String(a + b)), why: 'מינוס על מינוס הופך לפלוס: ' + M(a + ' + ' + b) + '.' };
          } else if (k === 1) {
            a = rnd(2, 5); x = rnd(1, 6) * (rnd(0, 1) ? 1 : -1);
            item = { q: N('-' + a + 'x = ' + (-a * x)), bad: N('x = ' + (-x)), good: N('x = ' + x), why: 'מחלקים ב־' + M('(-' + a + ')') + ' ולכן הסימן של ' + M('x') + ' מתהפך.' };
          } else {
            f = FR4[rnd(0, 2)];
            item = { q: f[0] + ' - ' + f[1], bad: N(f[3]), good: N(f[2]), why: 'הסימן אבד: מחסרים מספר גדול יותר, ולכן התוצאה שלילית.' };
          }
          open = false;
        }
        function draw() {
          chip.textContent = item.q + ' = ' + item.bad;
          sol.textContent = item.q + ' = ' + item.good;
          why.innerHTML = 'הפתרון הנכון: ' + M(item.good) + '. ' + item.why;
          sol.hidden = !open; why.hidden = !open;
        }
        box.querySelector('[data-roll]').addEventListener('click', function () { make(); ctx.sfx('click'); draw(); });
        box.querySelector('[data-show]').addEventListener('click', function () { open = !open; ctx.sfx(open ? 'correct' : 'click'); draw(); });
        make(); draw();
      }
    }
  });
}());
