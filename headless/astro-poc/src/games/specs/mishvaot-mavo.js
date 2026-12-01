/**
 * מאזני המשוואות — מבוא — an engine game (topic 7-33: equations and their
 * solutions, part 1).
 *
 * The idea: an equation is a balanced scale. Whatever you do to one pan you do
 * to the other, so the balance stays. Isolate x in x + a = b and in a·x = b
 * (clear the free number first, then divide by the coefficient), and always
 * check the answer by substitution.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main, SOFT = PAL.soft, LINE = PAL.line;
  var WARM = PAL.warm, WARM_SOFT = PAL.warmSoft, GOOD = PAL.good;
  var BAD = '#b91c1c', MUTED = '#475569';

  var W = 402, H = 300;
  /* The balance: pivot, beam half-length and the strings that hold the pans. */
  var PX = 201, PY = 90, BEAM = 108, STR = 86;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function num(n) { return n < 0 ? '\u2212' + Math.abs(n) : String(n); }

  /** One side of the scale as text: bags of x and single cubes. */
  function sideText(bags, cubes) {
    var parts = [];
    if (bags > 0) parts.push(bags === 1 ? 'x' : bags + 'x');
    if (cubes > 0) parts.push(String(cubes));
    return parts.length ? parts.join(' + ') : '0';
  }
  function eqText(bags, l, r) { return sideText(bags, l) + ' = ' + sideText(0, r); }

  function cubeItem(x, yb) {
    return '<rect x="' + x + '" y="' + (yb - 16) + '" width="16" height="16" rx="3" fill="' + MAIN
      + '" stroke="' + INK + '" stroke-width="1"/>'
      + '<text x="' + (x + 8) + '" y="' + (yb - 4.5) + '" font-size="10" text-anchor="middle" fill="#fff"'
      + ' direction="ltr" font-family="Secular One, sans-serif">1</text>';
  }
  function bagItem(x, yb) {
    return '<rect x="' + x + '" y="' + (yb - 24) + '" width="30" height="24" rx="9" fill="' + WARM_SOFT
      + '" stroke="' + WARM + '" stroke-width="1.8"/>'
      + '<text x="' + (x + 15) + '" y="' + (yb - 7) + '" font-size="16" text-anchor="middle" fill="' + INK
      + '" direction="ltr" font-family="Secular One, sans-serif">x</text>';
  }

  /** Items in rows that wrap, centred on a pan. */
  function flowItems(bags, cubes, cx, yb) {
    var seq = [], k, out = '';
    for (k = 0; k < bags; k++) seq.push('b');
    for (k = 0; k < cubes; k++) seq.push('c');
    var rows = [], cur = [], wid = 0;
    seq.forEach(function (t) {
      var iw = t === 'b' ? 32 : 18;
      if (wid + iw > 132 && cur.length) { rows.push({ a: cur, w: wid - 2 }); cur = []; wid = 0; }
      cur.push(t); wid += iw;
    });
    if (cur.length) rows.push({ a: cur, w: wid - 2 });
    rows.forEach(function (r, j) {
      var x = cx - r.w / 2, yb1 = yb - j * 24;
      r.a.forEach(function (t) {
        if (t === 'b') { out += bagItem(x, yb1); x += 32; }
        else { out += cubeItem(x, yb1); x += 18; }
      });
    });
    return out;
  }

  function panPlate(x, y) {
    return '<path d="M' + x + ' ' + y + ' L' + (x - 66) + ' ' + (y + STR) + ' M' + x + ' ' + y
      + ' L' + (x + 66) + ' ' + (y + STR) + '" stroke="' + LINE + '" stroke-width="2" fill="none"/>'
      + '<rect x="' + (x - 70) + '" y="' + (y + STR) + '" width="140" height="8" rx="4" fill="' + MAIN + '"/>';
  }

  /** The frame of the balance and the two beam ends for a given tilt in degrees. */
  function baseScale(angle) {
    var a = (angle || 0) * Math.PI / 180;
    var dx = BEAM * Math.cos(a), dy = BEAM * Math.sin(a);
    var lx = PX - dx, ly = PY + dy, rx = PX + dx, ry = PY - dy;
    return {
      lx: lx, ly: ly, rx: rx, ry: ry,
      html: '<rect x="151" y="266" width="100" height="8" rx="4" fill="' + INK + '"/>'
        + '<rect x="196" y="' + PY + '" width="10" height="178" rx="3" fill="' + INK + '"/>'
        + '<line id="beam" x1="' + lx + '" y1="' + ly + '" x2="' + rx + '" y2="' + ry + '" stroke="' + INK
        + '" stroke-width="8" stroke-linecap="round"/>'
    };
  }
  function hub() {
    return '<circle cx="' + PX + '" cy="' + PY + '" r="9" fill="' + WARM + '" stroke="' + INK + '" stroke-width="2"/>';
  }

  /** A still balance, used as the picture of a question. */
  function scaleArt(bags, l, r, angle) {
    var b = baseScale(angle);
    return b.html + panPlate(b.lx, b.ly) + flowItems(bags, l, b.lx, b.ly + STR - 2)
      + panPlate(b.rx, b.ry) + flowItems(0, r, b.rx, b.ry + STR - 2) + hub();
  }

  /** One pan as a focusable, draggable group: Enter, arrows and a drag all work. */
  function panGroup(id, lx, ly, label, bags, cubes) {
    return '<g id="' + id + '" tabindex="0" role="button" aria-label="' + label + '" style="cursor:grab">'
      + '<rect x="' + (lx - 72) + '" y="' + (ly - 16) + '" width="144" height="' + (STR + 26) + '" fill="transparent"/>'
      + panPlate(lx, ly) + flowItems(bags, cubes, lx, ly + STR - 2)
      + '</g>';
  }

  /* ---------- scene 1: take one cube from each pan ---------- */
  function pansScene(ctx) {
    var left = 3, right = 10, done = false, busy = false;
    var base = baseScale(0);
    var three = null;
    function label(side) {
      var count = side === 'L' ? 'שק איקס ו־' + left + ' קוביות' : right + ' קוביות';
      return (side === 'L' ? 'אגף שמאל: ' : 'אגף ימין: ') + count
        + '. Enter או רווח מורידים קובייה מכל אגף; חצים שמאלה וימינה עוברים לאגף השני';
    }
    function pan(id, side, x, y) {
      return '<g id="' + id + '" tabindex="0" role="button" aria-label="" style="cursor:default">'
        + panPlate(x, y) + '<g id="items' + side + '"></g>'
        + '<rect x="' + (x - 72) + '" y="' + (y - 16) + '" width="144" height="' + (STR + 26)
        + '" fill="transparent" style="cursor:grab"/>'
        + '</g>';
    }
    function update(angle) {
      var a = (angle || 0) * Math.PI / 180;
      var dx = BEAM * Math.cos(a), dy = BEAM * Math.sin(a);
      var lx = PX - dx, ly = PY + dy, rx = PX + dx, ry = PY - dy;
      var beam = ctx.el('beam');
      beam.setAttribute('x1', lx); beam.setAttribute('y1', ly);
      beam.setAttribute('x2', rx); beam.setAttribute('y2', ry);
      ctx.el('panL').setAttribute('transform', 'translate(' + (lx - base.lx) + ' ' + (ly - base.ly) + ')');
      ctx.el('panR').setAttribute('transform', 'translate(' + (rx - base.rx) + ' ' + (ry - base.ry) + ')');
      ctx.el('itemsL').innerHTML = flowItems(1, left, base.lx, base.ly + STR - 2);
      ctx.el('itemsR').innerHTML = flowItems(0, right, base.rx, base.ry + STR - 2);
      ctx.el('panL').setAttribute('aria-label', label('L'));
      ctx.el('panR').setAttribute('aria-label', label('R'));
      ctx.caption(m(eqText(1, left, right)));
      if (three) three.disabled = left < 3 || done;
    }
    function take(k) {
      if (done || busy) return;
      var n = Math.min(k, left);
      if (n <= 0) {
        ctx.note('כבר הורדת את כל הקוביות. נשאר ' + m('x = ' + right) + ', ואפשר להמשיך.');
        return;
      }
      left -= n; right -= n;
      ctx.sfx(n === 1 ? 'tick' : 'click');
      update(0);
      if (left === 0) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note('נשאר שק אחד לבד באגף שמאל, ולכן ' + m('x = ' + right) + '. בדיקה: ' + m(right + ' + 3 = 10') + '.', 'good');
        ctx.say('מצוין. הורדת אותו מספר משני האגפים, ולכן המאזניים נשארו מאוזנים.', { mood: 'happy', attn: true });
        ctx.solved();
      } else {
        ctx.note((n === 1 ? 'הורדת קובייה אחת מכל אגף. ' : 'הורדת ' + m(String(n)) + ' קוביות מכל אגף. ')
          + 'נשאר ' + m(eqText(1, left, right)) + ', והמאזניים עדיין מאוזנים.');
      }
    }
    ctx.draw(base.html + pan('panL', 'L', base.lx, base.ly) + pan('panR', 'R', base.rx, base.ry) + hub());
    ['panL', 'panR'].forEach(function (id) {
      var node = ctx.el(id);
      ctx.register(id, node);
      node.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          take(1);
        } else if (e.key.indexOf('Arrow') === 0) {
          e.preventDefault();
          var to = ctx.el(id === 'panL' ? 'panR' : 'panL');
          if (to) to.focus();
        }
      });
      var sx = 0, sy = 0, moved = 0;
      ctx.drag(node, {
        start: function (x, y) { sx = x; sy = y; moved = 0; },
        move: function (x, y) { moved = Math.hypot(x - sx, y - sy); },
        end: function () { if (moved > 30) take(1); }
      });
    });
    ctx.button(m('\u22121') + ' משני האגפים', function () { take(1); }, { target: 'minus1', id: 'minus1' });
    three = ctx.button(m('\u22123') + ' משני האגפים', function () { take(3); }, { ghost: true, id: 'minus3' });
    ctx.button('איפוס', function () {
      if (busy) return;
      left = 3; right = 10; done = false;
      ctx.sfx('click');
      update(0);
      ctx.note('חזרנו להתחלה: שק אחד ושלוש קוביות מול עשר קוביות.');
    }, { ghost: true, id: 'reset1' });
    ctx.button('הסר קובייה מאגף אחד בלבד', function () {
      if (done || busy) return;
      busy = true;
      ctx.sfx('error');
      update(-9);
      ctx.note('המאזניים נוטים: הורדת קובייה רק מאגף אחד. צריך להסיר גם מהאגף השני, אחרת האיזון נשבר.');
      ctx.later(function () {
        update(0);
        busy = false;
        ctx.note('החזרנו את הקובייה. עכשיו הורד זוג: קובייה אחת מכל אגף.');
      }, 1700);
    }, { ghost: true, id: 'oneSide' });
    update(0);
    ctx.note('באגף שמאל שק אחד של ' + m('x') + ' ועוד שלוש קוביות. באגף ימין עשר קוביות. הורד קובייה מכל אגף, פעם אחר פעם.');
  }

  /* ---------- scene 3: clear the cubes, then divide ---------- */
  function twoStepScene(ctx) {
    var left = 3, right = 11, divided = false, done = false;
    var rm = null, d2 = null, d3 = null, chk = null;
    function draw() {
      ctx.draw(scaleArt(divided ? 1 : 2, left, right, 0));
      ctx.caption(m(eqText(divided ? 1 : 2, left, right)));
      if (rm) rm.disabled = left === 0 || divided;
      if (d2) d2.disabled = divided;
      if (d3) d3.disabled = divided;
      if (chk) chk.disabled = false;
    }
    function clear() {
      if (done || divided) return;
      if (left === 0) {
        ctx.note('הקוביות כבר הוסרו. נשאר ' + m('2x = 8') + ': עכשיו מחלקים.');
        return;
      }
      right -= left;
      left = 0;
      ctx.sfx('click');
      draw();
      ctx.note('הורדת שלוש קוביות מכל אגף: ' + m('2x = 8') + '. שני שקים שווים שמונה, ולכן מחלקים בשני השקים.');
    }
    function divide(by) {
      if (done || divided) return;
      if (left > 0) {
        ctx.sfx('error');
        ctx.note('עדיין יש ' + m('+' + left) + ' באגף השמאלי. קודם מסלקים את הקוביות משני האגפים, ורק אחר כך מחלקים.');
        return;
      }
      if (by !== 2) {
        ctx.sfx('error');
        ctx.note('המקדם הוא ' + m('2') + ', לא ' + m('3') + ': יש שני שקים של ' + m('x') + ', ולכן מחלקים ב־' + m('2') + '.');
        return;
      }
      divided = true;
      right = 4;
      ctx.sfx('correct');
      draw();
      ctx.note('חילקת את שני האגפים ב־' + m('2') + ': ' + m('2x \u00F7 2 = x') + ' ו־' + m('8 \u00F7 2 = 4')
        + '. נשאר ' + m('x = 4') + '. עכשיו בדוק בהצבה.');
    }
    function verify() {
      if (done) return;
      if (!divided) {
        ctx.sfx('error');
        ctx.note('עוד לא בודדת את ' + m('x') + '. קודם מסלקים את ה־' + m('+3') + ' משני האגפים, ואז מחלקים ב־' + m('2') + '.');
        return;
      }
      done = true;
      ctx.sfx('correct');
      ctx.burst(18);
      ctx.note('מציבים ' + m('x = 4') + ' במשוואה המקורית: ' + m('2 \u00B7 4 + 3 = 8 + 3 = 11') + '. שני האגפים שווים, הפתרון נכון.', 'good');
      ctx.say('קודם הסרת את הקוביות, אחר כך חילקת, ובסוף בדקת. ככה פותרים בלי לנחש.', { mood: 'happy', attn: true });
      ctx.solved();
    }
    rm = ctx.button('הורד ' + m('3') + ' משני האגפים', clear, { target: 's3rm', id: 's3rm' });
    d2 = ctx.button(m('\u00F72') + ' משני האגפים', function () { divide(2); }, { ghost: true, id: 's3d2' });
    d3 = ctx.button(m('\u00F73') + ' משני האגפים', function () { divide(3); }, { ghost: true, id: 's3d3' });
    chk = ctx.button('בדוק בהצבה', verify, { ghost: true, target: 's3chk', id: 's3chk' });
    ctx.button('איפוס', function () {
      if (done) return;
      left = 3; right = 11; divided = false;
      ctx.sfx('click');
      draw();
      ctx.note('חזרנו להתחלה: ' + m('2x + 3 = 11') + '.');
    }, { ghost: true, id: 's3reset' });
    draw();
    ctx.note('באגף שמאל שני שקים של ' + m('x') + ' ועוד שלוש קוביות, באגף ימין אחת עשרה קוביות. מה מסלקים קודם?');
  }

  /* ---------- scene 5: from a story to an equation, then solve ---------- */
  function storyScene(ctx) {
    var TILES = [
      { id: 'tileX', t: 'x', slot: 0, aria: 'הספר, שהוא האיקס' },
      { id: 'tileP', t: '+ 5', slot: 1, aria: 'ועוד חמישה שקלים' },
      { id: 'tileEq', t: '=', slot: 2, aria: 'סימן השוויון' },
      { id: 'tileN', t: '17', slot: 3, aria: 'שבעה עשר, הסכום הכולל' }
    ];
    var DISPLAY = ['tileN', 'tileP', 'tileEq', 'tileX'];
    var WHY = {};
    WHY.tileP = 'חמישה שקלים מתווספים למחיר הספר, ולכן הם באים אחרי ה־' + m('x') + '.';
    WHY.tileEq = 'סימן השוויון בא בין שני האגפים. קודם בונים את האגף השמאלי.';
    WHY.tileN = 'שבעה עשר הוא הסכום הכולל, ולכן הוא בצד ימין, אחרי סימן השוויון.';
    var placed = [], phase = 1, guess = 10, done = false, verdict = null;
    var reset = null, checkBtn = null;

    function defOf(id) {
      return TILES.filter(function (t) { return t.id === id; })[0];
    }
    function isPlaced(t) { return placed.indexOf(t) >= 0; }
    function visibleTiles() {
      return DISPLAY.filter(function (k) { return !isPlaced(defOf(k)); });
    }

    function build() {
      var out = '<text x="201" y="20" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif"'
        + ' font-size="13" font-weight="700" fill="' + MUTED + '">בנה את המשוואה</text>';
      for (var i = 0; i < 4; i++) {
        var sx = 27 + i * 90;
        out += '<rect id="slot' + i + '" x="' + sx + '" y="32" width="78" height="54" rx="12" fill="' + SOFT
          + '" stroke="' + LINE + '" stroke-width="2" stroke-dasharray="6 5"/>'
          + '<text id="slotT' + i + '" x="' + (sx + 39) + '" y="68" text-anchor="middle" direction="ltr"'
          + ' font-family="Secular One, sans-serif" font-size="16" fill="' + LINE + '">' + (i + 1) + '</text>';
      }
      out += '<path d="M201 170 L201 150" stroke="' + LINE + '" stroke-width="2.5" stroke-dasharray="5 4"/>'
        + '<path d="M194 157 L201 149 L208 157" fill="none" stroke="' + LINE + '" stroke-width="2.5" stroke-linecap="round"/>'
        + '<text x="201" y="184" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif"'
        + ' font-size="13" font-weight="700" fill="' + MUTED + '">גרור אריח לשורה העליונה, או לחץ עליו</text>';
      DISPLAY.forEach(function (id, j) {
        var t = defOf(id);
        var tx = 27 + j * 90;
        out += '<g id="' + id + '" tabindex="0" role="button" aria-label="אריח: ' + t.aria + '; לחץ או גרור לשורה העליונה">'
          + '<rect x="' + tx + '" y="194" width="78" height="66" rx="12" fill="' + SOFT + '" stroke="' + MAIN + '" stroke-width="2"/>'
          + '<text x="' + (tx + 39) + '" y="238" text-anchor="middle" direction="ltr"'
          + ' font-family="Secular One, sans-serif" font-size="26" fill="' + MAIN + '">' + t.t + '</text>'
          + '<rect x="' + tx + '" y="194" width="78" height="66" fill="transparent" style="cursor:grab"/>'
          + '</g>';
      });
      ctx.draw(out);
      wireTiles();
      update();
    }

    function update() {
      for (var i = 0; i < 4; i++) {
        var t = placed[i];
        var frame = ctx.el('slot' + i), txt = ctx.el('slotT' + i);
        if (!frame || !txt) return;
        if (t) {
          frame.setAttribute('fill', '#fff');
          frame.setAttribute('stroke', MAIN);
          frame.removeAttribute('stroke-dasharray');
          txt.textContent = t.t;
          txt.setAttribute('fill', INK);
          txt.setAttribute('font-size', '26');
        } else {
          frame.setAttribute('fill', SOFT);
          frame.setAttribute('stroke', LINE);
          frame.setAttribute('stroke-dasharray', '6 5');
          txt.textContent = String(i + 1);
          txt.setAttribute('fill', LINE);
          txt.setAttribute('font-size', '16');
        }
      }
      DISPLAY.forEach(function (id) {
        var node = ctx.el(id);
        if (node) node.style.display = isPlaced(defOf(id)) ? 'none' : '';
      });
      var list = visibleTiles();
      if (list.length) ctx.register('tiles', ctx.el(list[0]));
      ctx.caption(placed.length
        ? 'המשוואה שלך: ' + m(placed.map(function (t) { return t.t; }).join(' '))
        : 'עוד אין אריחים במשוואה.');
    }

    function focusTile(id, dir) {
      var list = visibleTiles();
      var at = list.indexOf(id);
      var to = list[clamp(at + dir, 0, list.length - 1)];
      var node = to && ctx.el(to);
      if (node) node.focus();
    }

    function wireTiles() {
      DISPLAY.forEach(function (id) {
        var node = ctx.el(id);
        if (!node) return;
        var t = defOf(id);
        node.addEventListener('click', function () { place(t); });
        node.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
            e.preventDefault();
            place(t);
            var next = visibleTiles()[0];
            if (next && ctx.el(next)) ctx.el(next).focus();
          } else if (e.key.indexOf('Arrow') === 0) {
            e.preventDefault();
            focusTile(id, e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1);
          }
        });
        var sx = 0, sy = 0, mx = 0, my = 0;
        ctx.drag(node, {
          start: function (x, y) { sx = x; sy = y; mx = 0; my = 0; },
          move: function (x, y) {
            mx = x - sx; my = y - sy;
            node.setAttribute('transform', 'translate(' + mx + ' ' + my + ')');
          },
          end: function () {
            node.removeAttribute('transform');
            if (Math.abs(my) > 40 || Math.abs(mx) > 70) place(t);
          }
        });
      });
    }

    function place(t) {
      if (phase !== 1) return;
      if (t.slot !== placed.length) {
        ctx.sfx('error');
        ctx.note(placed.length === 0 ? WHY[t.id] : 'כבר שמנו את ' + m('x') + '. מה נוספים למחיר הספר?');
        return;
      }
      placed.push(t);
      ctx.sfx('click');
      update();
      if (placed.length === 4) {
        phase = 2;
        ctx.later(startSolve, 800);
        return;
      }
      ctx.note(placed.length === 1 ? 'יפה. עכשיו מה מתווסף למחיר הספר?'
        : placed.length === 2 ? 'עכשיו סימן השוויון.' : 'מה הסכום הכולל?');
    }

    function startSolve() {
      if (phase !== 2) return;
      if (reset) reset.hidden = true;
      if (checkBtn) checkBtn.hidden = false;
      ctx.extra('<div class="stepper" dir="ltr" style="align-self:stretch">'
        + '<div class="unit" dir="ltr">'
        + '<button type="button" id="s5minus" aria-label="הקטן את מחיר הספר">\u2212</button>'
        + '<bdi class="math var" dir="ltr">x =</bdi>'
        + '<bdi class="var math" dir="ltr" data-v aria-live="polite">' + num(guess) + '</bdi>'
        + '<button type="button" id="s5plus" aria-label="הגדל את מחיר הספר">+</button></div></div>');
      var minus = ctx.el('s5minus'), plus = ctx.el('s5plus');
      minus.addEventListener('click', function () { step(-1); });
      plus.addEventListener('click', function () { step(1); });
      ctx.register('s5step', plus);
      drawSolve();
      ctx.note('בנינו ' + m('x + 5 = 17') + '. הספר ועוד חמישה שקלים שווים שבעה עשר. בחר את מחיר הספר ובדוק בהצבה.');
    }

    function step(d) {
      if (done) return;
      guess = clamp(guess + d, 0, 25);
      verdict = null;
      ctx.sfx('tick');
      var box = ctx.el('sceneExtra');
      var v = box && box.querySelector('[data-v]');
      if (v) v.textContent = num(guess);
      drawSolve();
    }

    function drawSolve() {
      var out = '<text x="201" y="62" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif"'
        + ' font-size="32" fill="' + INK + '">x + 5 = 17</text>'
        + '<text x="201" y="104" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif"'
        + ' font-size="15" font-weight="700" fill="' + MUTED + '">כמה עולה הספר לבד?</text>'
        + '<rect x="141" y="124" width="120" height="54" rx="14" fill="' + SOFT + '" stroke="' + MAIN + '" stroke-width="2"/>'
        + '<text x="201" y="162" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif"'
        + ' font-size="28" fill="' + MAIN + '">x = ' + num(guess) + '</text>';
      if (verdict) {
        var col = verdict.ok ? GOOD : BAD;
        out += '<text x="201" y="222" text-anchor="middle" direction="ltr" font-family="Secular One, sans-serif"'
          + ' font-size="24" fill="' + col + '">' + verdict.math + '</text>'
          + '<text x="201" y="254" text-anchor="middle" direction="rtl" font-family="Heebo, sans-serif"'
          + ' font-size="14" font-weight="700" fill="' + col + '">' + verdict.heb + '</text>';
      }
      ctx.draw(out);
      ctx.caption(m('x + 5 = 17'));
    }

    function check() {
      if (phase !== 2 || done) return;
      var sum = guess + 5;
      var right = sum === 17;
      verdict = {
        ok: right,
        math: guess + ' + 5 = ' + sum,
        heb: right ? 'נכון! זה מחיר הספר' : 'לא נכון. נסה ערך אחר'
      };
      drawSolve();
      if (right) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.note('הצבה: ' + m('12 + 5 = 17') + '. שני האגפים שווים, ולכן הספר עולה ' + m('12') + ' ש״ח.', 'good');
        ctx.say('מצאת את המחיר ובדקת אותו בהצבה. ' + m('17 \u2212 5 = 12') + ', ובדיקה חוזרת מאשרת.', { mood: 'happy', attn: true });
        ctx.solved();
      } else {
        ctx.sfx('error');
        if (guess === 17) {
          ctx.note('הצבת את הסכום הכולל עצמו: ' + m('17 + 5 = 22') + ', לא ' + m('17') + '. ה־' + m('17') + ' הוא הספר והתוספת יחד.');
        } else {
          ctx.note('הצבה: ' + m(guess + ' + 5 = ' + sum) + ', אבל הסיפור אומר ' + m('17') + '. חשב מה נשאר כשמורידים ' + m('5') + ' מהסכום.');
        }
      }
    }

    reset = ctx.button('נקה את השורה', function () {
      if (phase !== 1) return;
      placed = [];
      ctx.sfx('click');
      update();
      ctx.note('שורה נקייה. באיזה אריח מתחילים?');
    }, { ghost: true, id: 's5clear' });
    checkBtn = ctx.button('בדוק בהצבה', check, { ghost: true, target: 's5check', id: 's5check' });
    checkBtn.hidden = true;
    build();
    ctx.note('הספר הוא ה־' + m('x') + '. הוא ועוד ' + m('5') + ' ש״ח עולים ' + m('17') + ' ש״ח. בנה את המשוואה.');
  }

  /** A still balance as the picture of a question. */
  function stillScale(bags, l, r, cap) {
    return function (ctx) {
      ctx.draw(scaleArt(bags, l, r, 0));
      ctx.caption(cap);
    };
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'משוואה היא מאזניים',
      sub: 'מה שעושים לאגף אחד עושים גם לשני, וכך המאזניים נשארים מאוזנים.',
      tip: 'שלום, אני אליהו. היום נלמד לפתור משוואה כמו מאזניים: כל פעולה נעשית בשני האגפים.',
      emoji: '⚖️',
      eq: m('x + 3 = 10'),
      art: '<svg viewBox="0 0 ' + W + ' ' + H + '" width="230" style="display:block;max-width:100%;height:auto">'
        + scaleArt(1, 3, 10, 0) + '</svg>',
      note: 'במאזניים האלה שק אחד של ' + m('x') + ' ועוד שלוש קוביות שוקלים כמו עשר קוביות. כמה שוקל השק לבד?',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מורידים משני האגפים',
      sub: 'בגרירה, בכפתורים או במקלדת — הורד קובייה אחת מכל אגף, עד שיישאר רק השק.',
      tip: 'המאזניים מאוזנים: ' + m('x + 3 = 10') + '. הורד אותו מספר משני האגפים ותראה מה נשאר.',
      cue: 'הורד קוביות משני האגפים עד שיישאר רק השק',
      cueDone: 'נשאר x לבד. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים: בכף השמאלית שק של איקס ועוד שלוש קוביות, בכף הימנית עשר קוביות; הכפות לחיצות ונגררות',
      nudge: { target: 'panL', text: 'גרור את הכף, או לחץ עליה ולחץ Enter, כדי להוריד קובייה מכל אגף.' },
      setup: pansScene
    },
    {
      mode: 'quiz',
      tA: 'פתור: ', tM: 'x + 7 = 12',
      sub: 'מה שעושים לאגף אחד עושים גם לשני.',
      tip: 'כדי להשאיר את ' + m('x') + ' לבד, מסלקים את ה־' + m('7') + ' משני האגפים.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים: שק של איקס ושבע קוביות מול שתים עשרה קוביות',
      setup: stillScale(1, 7, 12, m('x + 7 = 12')),
      win: 'נכון. הורדת 7 משני האגפים: ' + m('12 \u2212 7 = 5') + '.',
      wrongSay: 'אותה פעולה בשני האגפים. מה מבטל את ' + m('+ 7') + '?',
      opts: [
        { t: m('x = 19'), f: 'חיברת את ' + m('7') + ' ל־' + m('12') + '. ה־' + m('7') + ' מצטרף ל־' + m('x') + ', ולכן מחסירים אותו משני האגפים.' },
        { t: m('x = 5'), c: true, f: 'נכון: ' + m('12 \u2212 7 = 5') + '. בדיקה: ' + m('5 + 7 = 12') + '.' },
        { t: m('x = 7'), f: 'זה המספר שמחסירים, לא התוצאה. אחרי שמורידים ' + m('7') + ' נשאר ' + m('12 \u2212 7 = 5') + '.' },
        { t: m('x = 12'), f: m('12') + ' הוא הסכום הכולל, והוא כולל גם את ' + m('7') + '. לכן ' + m('x') + ' קטן ממנו.' }
      ],
      hints: [
        'כדי להשאיר את ' + m('x') + ' לבד, צריך לבטל את ' + m('+ 7') + '. איזו פעולה מבטלת חיבור?',
        'החסר ' + m('7') + ' משני האגפים: ' + m('12 \u2212 7 = 5') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'קודם מסלקים, אחר כך מחלקים',
      sub: 'שני שקים ועוד שלוש קוביות. בחר את הפעולה בכפתורים, או ב־Tab ו־Enter.',
      tip: 'כאן יש שני שקים של ' + m('x') + ' ועוד שלוש קוביות. קודם מסלקים את הקוביות, ורק אחר כך מחלקים.',
      cue: 'הגע ל־x = 4 ובדוק בהצבה',
      cueDone: 'בדקת את הפתרון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים: שני שקי איקס ושלוש קוביות בכף השמאלית, אחת עשרה קוביות בכף הימנית',
      nudge: { target: 's3rm', text: 'לחץ על "הורד 3 משני האגפים" כדי להתחיל.' },
      setup: twoStepScene
    },
    {
      mode: 'quiz',
      tA: 'פתור: ', tM: '3x = 21',
      sub: 'שלושה שקים שווים עשרים ואחת קוביות.',
      tip: 'כשאין מספר חופשי, מחלקים במספר השקים: במקדם של ' + m('x') + '.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'מאזניים: שלושה שקי איקס בכף השמאלית, עשרים ואחת קוביות בכף הימנית',
      setup: stillScale(3, 0, 21, m('3x = 21')),
      win: 'נכון. שלושה שקים שווים ' + m('21') + ', ולכן ' + m('21 \u00F7 3 = 7') + '.',
      wrongSay: 'יש שלושה שקים, ולכן מחלקים בשלוש. איזו פעולה מתאימה?',
      opts: [
        { t: m('x = 7'), c: true, f: 'נכון: ' + m('21 \u00F7 3 = 7') + '. בדיקה: ' + m('3 \u00B7 7 = 21') + '.' },
        { t: m('x = 24'), f: 'חיברת ' + m('3') + ' ל־' + m('21') + '. שלושה שקים שווים ' + m('21') + ', ולכן מחלקים, לא מוסיפים.' },
        { t: m('x = 18'), f: 'החסרת ' + m('3') + '. החיסור מבטל חיבור, אבל כאן אין חיבור: יש שלושה שקים שווים, ולכן מחלקים.' },
        { t: m('x = 63'), f: 'הכפלת ב־' + m('3') + '. ה־' + m('3') + ' אומר כמה שקים, ולכן מחלקים בו.' }
      ],
      hints: [
        'יש שלושה שקים של ' + m('x') + ' ואין מספר חופשי. מחלקים במספר השקים.',
        'חלק את שני האגפים ב־' + m('3') + ': ' + m('21 \u00F7 3') + ' הוא הפתרון.'
      ]
    },
    {
      mode: 'scene',
      tA: 'מתרגמים סיפור למשוואה',
      sub: 'ספר ועוד 5 ש״ח עולים 17 ש״ח. בגרירה, בלחיצה או בחיצים — בנה את המשוואה, ואז מצא את מחיר הספר.',
      tip: 'קרא את הסיפור לאט: הספר הוא ה־' + m('x') + '. מה נוספים לו, ומה התוצאה?',
      cue: 'בנה את המשוואה, ואז מצא את מחיר הספר',
      cueDone: 'מצאת את מחיר הספר ובדקת אותו. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'ארבע משבצות ריקות לשורת המשוואה ומתחתן ארבעה אריחים: שבעה עשר, ועוד חמישה, סימן שוויון ואיקס',
      nudge: { target: 'tiles', text: 'גרור אריח לשורה העליונה, או לחץ עליו.' },
      setup: storyScene
    },
    {
      mode: 'quiz',
      tA: 'איזו משוואה מתאימה?',
      sub: 'מספר כפול 4 פחות 2 שווה 10.',
      tip: 'מילה אחרי מילה: "כפול 4" הוא ' + m('4x') + ', ו"פחות 2" הוא ' + m('\u2212 2') + '.',
      btn: 'המשך ←',
      win: 'נכון. קודם כפול 4, אחר כך פחות 2.',
      wrongSay: 'קרא שוב: מה כופלים, ומה מחסירים?',
      opts: [
        { t: m('4x + 2 = 10'), f: '"פחות 2" הוא חיסור, לא חיבור. הסימן צריך להיות מינוס.' },
        { t: m('2x \u2212 4 = 10'), f: 'החלפת בין השניים: "כפול 4" נותן ' + m('4x') + ', ורק אחר כך מחסירים ' + m('2') + '.' },
        { t: m('4x \u2212 2 = 10'), c: true, f: 'נכון: ' + m('4x') + ' הוא המספר כפול ' + m('4') + ', ' + m('\u2212 2') + ' הוא פחות ' + m('2') + ', והתוצאה ' + m('10') + '.' },
        { t: m('4(x \u2212 2) = 10'), f: 'בסוגריים כופלים את כל מה שבפנים. כאן כופלים את המספר ב־' + m('4') + ', ואז מחסירים ' + m('2') + '.' }
      ],
      hints: [
        '"מספר" הוא ' + m('x') + ', ו"כפול 4" הופך אותו ל־' + m('4x') + '.',
        '"פחות 2" בא אחרי הכפל, בלי סוגריים.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'צייד הטעויות',
      sub: 'התרגיל ' + m('x + 4 = 9') + ' נפתר כ־' + m('x = 13') + '. מה הטעות?',
      tip: 'בדוק בהצבה: הצב ' + m('13') + ' במקום ' + m('x') + ' וראה אם שני האגפים שווים.',
      btn: 'לסיכום ←',
      win: 'נכון. במקום להחסיר ' + m('4') + ', הוא הוסיף: ' + m('9 + 4 = 13') + '. בדיקה: ' + m('13 + 4 = 17') + ', לא ' + m('9') + '. הפתרון הוא ' + m('x = 5') + '.',
      wrongSay: 'הצב את ' + m('13') + ' במשוואה. האם ' + m('13 + 4') + ' שווה ל־' + m('9') + '?',
      opts: [
        { t: 'צריך לחלק ב־4', f: 'הפעולה שמבטלת חיבור היא חיסור, לא חילוק. ה־' + m('4') + ' הוא מספר חופשי, לא מקדם.' },
        { t: 'צריך להכפיל ב־9', f: 'כפל לא מבטל חיבור. כדי להשאיר את ' + m('x') + ' לבד, מחסירים את ' + m('4') + ' משני האגפים.' },
        { t: 'אין טעות', f: 'בדוק בהצבה: ' + m('13 + 4 = 17') + ', אבל המשוואה אומרת ' + m('9') + '. יש טעות.' },
        { t: 'הוסיף 4 לשני האגפים במקום להחסיר', c: true, f: 'נכון: ' + m('9 + 4 = 13') + ', אבל נכון להחסיר: ' + m('9 \u2212 4 = 5') + '.' }
      ],
      hints: [
        'הצב את ' + m('x = 13') + ' בתרגיל: ' + m('13 + 4 = 17') + ', לא ' + m('9') + '.',
        'הפתרון יצא גדול מהמספר שבתרגיל. מה היה אמור לעשות עם ה־' + m('4') + '?'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת את מבוא המשוואות',
      sub: 'משוואה היא מאזניים: אותה פעולה בשני האגפים, עד ש־x נשאר לבד, ואז בדיקה בהצבה.',
      tip: 'כל הכבוד. עכשיו אתה יודע לבודד את x ולבדוק את הפתרון.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'החוק שלקחת איתך:',
      formula: 'מה שעושים לאגף אחד עושים גם לשני. ' + m('x + a = b → x = b \u2212 a') + ' · ' + m('a \u00B7 x = b → x = b \u00F7 a')
    }
  ];

  window.NoamGame.boot({
    slug: 'mishvaot-mavo',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'ביטול חיבור בחיסור', math: 'x + 7 = 12' },
      { step: 4, name: 'חילוק במקדם', math: '3x = 21' },
      { step: 6, name: 'תרגום סיפור למשוואה', math: '4x \u2212 2 = 10' },
      { step: 7, name: 'בדיקת פתרון בהצבה', math: 'x + 4 = 9' }
    ],
    bonus: {
      label: 'מכונת המשוואות ⚖️',
      closeLabel: 'סגור את המכונה',
      hint: 'קבל משוואה חדשה, מצא את x ובדוק אותה בהצבה.',
      setup: function (box, ctx) {
        var q = null, guess = 0;
        function pick(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
        function roll() {
          var kind = pick(0, 2);
          if (kind === 0) {
            var x1 = pick(2, 9), a1 = pick(2, 9);
            q = { kind: 0, a: a1, b: x1 + a1, x: x1 };
          } else if (kind === 1) {
            var a2 = pick(2, 9), b2 = pick(1, 9);
            q = { kind: 1, a: a2, b: b2, x: a2 + b2 };
          } else {
            var c = pick(2, 6), x3 = pick(2, 9);
            q = { kind: 2, a: c, b: c * x3, x: x3 };
          }
        }
        function eqOf() {
          if (q.kind === 0) return 'x + ' + q.a + ' = ' + q.b;
          if (q.kind === 1) return 'x \u2212 ' + q.a + ' = ' + q.b;
          return q.a + 'x = ' + q.b;
        }
        function subOf(v) {
          if (q.kind === 0) return v + ' + ' + q.a + ' = ' + (v + q.a);
          if (q.kind === 1) return v + ' \u2212 ' + q.a + ' = ' + (v - q.a);
          return q.a + ' \u00B7 ' + v + ' = ' + (q.a * v);
        }
        function valueOf(v) {
          if (q.kind === 0) return v + q.a;
          if (q.kind === 1) return v - q.a;
          return q.a * v;
        }
        box.innerHTML = '<div class="bTitle">מכונת המשוואות</div>'
          + '<div class="bSub">בחר את הפתרון ובדוק אותו בהצבה. המכונה מציבה אותו בשני האגפים.</div>'
          + '<div class="bChip" data-eq dir="ltr"></div>'
          + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr">'
          + '<button type="button" data-d="-1" aria-label="הקטן את הפתרון">\u2212</button>'
          + '<bdi class="math var" dir="ltr">x =</bdi>'
          + '<bdi class="var math" dir="ltr" data-g aria-live="polite">0</bdi>'
          + '<button type="button" data-d="1" aria-label="הגדל את הפתרון">+</button></div></div>'
          + '<div class="bForms" data-sol dir="ltr" hidden></div>'
          + '<div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק בהצבה</button>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">🎲 משוואה חדשה</button>';
        var chip = box.querySelector('[data-eq]');
        var gEl = box.querySelector('[data-g]');
        var sol = box.querySelector('[data-sol]');
        var ok = box.querySelector('[data-ok]');
        function show() {
          chip.textContent = eqOf();
          gEl.textContent = num(guess);
          sol.hidden = true;
          ok.hidden = true;
        }
        box.querySelectorAll('[data-d]').forEach(function (b) {
          b.addEventListener('click', function () {
            guess = clamp(guess + Number(b.getAttribute('data-d')), -5, 25);
            ctx.sfx('click');
            show();
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var val = valueOf(guess);
          sol.innerHTML = '<div>' + subOf(guess) + '</div>';
          sol.hidden = false;
          ok.hidden = false;
          if (val === q.b) {
            ctx.sfx('correct');
            ok.style.color = '#1d7a46';
            ok.textContent = 'נכון! שני האגפים שווים ' + num(q.b) + '.';
          } else {
            ctx.sfx('error');
            ok.style.color = '#b91c1c';
            ok.textContent = 'עוד לא: בהצבה יצא ' + num(val) + ' במקום ' + num(q.b) + '. נסה ערך אחר.';
          }
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          roll();
          guess = 0;
          ctx.sfx('click');
          show();
        });
        roll();
        show();
      }
    }
  });
}());
