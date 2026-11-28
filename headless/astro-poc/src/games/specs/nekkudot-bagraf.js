/**
 * נקודות על הגרף — an engine game (topic 7-31, points on a graph in the first quadrant).
 *
 * The idea: an ordered pair (x, y) is an instruction — first x steps to the right
 * along the horizontal axis, then y steps up along the vertical axis. The order
 * matters: (2, 5) and (5, 2) are different points. A point on the horizontal
 * axis is (x, 0), and a point on the vertical axis is (0, y).
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;

  /* The graph: x and y from 0 to 10, one unit = 29 viewBox units. */
  var W = 402, H = 358, UNIT = 29, OX = 60, OY = 320;
  var MUTED = '#475569', ORANGE = '#b45309';
  var C3 = '#7c3aed', C4 = '#be123c';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function num(v) { return v < 0 ? '\u2212' + Math.abs(v) : String(v); }
  function pair(x, y) { return '(' + num(x) + ', ' + num(y) + ')'; }
  function px(v) { return OX + UNIT * v; }
  function py(v) { return OY - UNIT * v; }

  function svgText(x, y, label, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif"'
      + ' font-size="' + (size || 12) + '" fill="' + (colour || PAL.ink) + '"'
      + ' text-anchor="' + (anchor || 'middle') + '">' + label + '</text>';
  }
  /** A label with a white halo, so it stays readable on top of the grid. */
  function haloText(x, y, label, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif"'
      + ' font-size="13" fill="' + colour + '" text-anchor="' + (anchor || 'middle') + '"'
      + ' stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">' + label + '</text>';
  }

  function dot(x, y, colour, r) {
    return '<circle cx="' + px(x) + '" cy="' + py(y) + '" r="' + (r || 7) + '" fill="' + colour
      + '" stroke="#fff" stroke-width="2.5"/>';
  }
  /** The two dashed legs from the origin: right x, then up y. */
  function route(x, y, colour) {
    return '<polyline points="' + px(0) + ',' + OY + ' ' + px(x) + ',' + OY + ' ' + px(x) + ',' + py(y) + '"'
      + ' fill="none" stroke="' + (colour || PAL.dark) + '" stroke-width="2.2" stroke-dasharray="5 4"'
      + ' stroke-linejoin="round" stroke-linecap="round"/>';
  }

  /** The 10 by 10 grid, both axes, the tick numbers and the x and y labels. */
  function grid() {
    var html = '<rect x="' + px(0) + '" y="' + py(10) + '" width="' + (10 * UNIT) + '" height="' + (10 * UNIT)
      + '" fill="#fff" stroke="' + PAL.line + '" stroke-width="1.2"/>';
    var k;
    for (k = 1; k < 10; k++) {
      html += '<line x1="' + px(k) + '" y1="' + py(10) + '" x2="' + px(k) + '" y2="' + OY + '" stroke="' + PAL.line + '" stroke-width="0.8"/>'
        + '<line x1="' + px(0) + '" y1="' + py(k) + '" x2="' + px(10) + '" y2="' + py(k) + '" stroke="' + PAL.line + '" stroke-width="0.8"/>';
    }
    html += '<line x1="' + (px(0) - 10) + '" y1="' + OY + '" x2="' + (px(10) + 14) + '" y2="' + OY + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<line x1="' + OX + '" y1="' + (OY + 10) + '" x2="' + OX + '" y2="' + (py(10) - 14) + '" stroke="' + PAL.ink + '" stroke-width="2"/>'
      + '<path d="M' + (px(10) + 6) + ' ' + (OY - 5) + ' L' + (px(10) + 15) + ' ' + OY + ' L' + (px(10) + 6) + ' ' + (OY + 5) + ' Z" fill="' + PAL.ink + '"/>'
      + '<path d="M' + (OX - 5) + ' ' + (py(10) - 6) + ' L' + OX + ' ' + (py(10) - 15) + ' L' + (OX + 5) + ' ' + (py(10) - 6) + ' Z" fill="' + PAL.ink + '"/>';
    for (k = 0; k <= 10; k++) {
      html += svgText(px(k), OY + 17, num(k), 12, MUTED) + svgText(OX - 9, py(k) + 4, num(k), 12, MUTED, 'end');
    }
    return html + svgText(px(10) + 20, OY + 5, 'x', 15, PAL.ink) + svgText(OX + 9, py(10) - 10, 'y', 15, PAL.ink, 'start');
  }

  /** A draggable point. The transparent circle is the touch target. */
  function pointHandle(id, label, colour) {
    return '<g id="' + id + '" tabindex="0" role="button" aria-label="' + label + '" style="cursor:grab">'
      + '<circle r="30" fill="transparent"/><circle r="17" fill="none" stroke="' + colour + '" stroke-width="2" opacity=".35"/>'
      + '<circle r="9" fill="' + colour + '" stroke="#fff" stroke-width="3"/></g>';
  }

  /** A slider on one axis: a long transparent track and a round knob. */
  function sliderHandle(id, axis, label, colour) {
    var track = axis === 'x'
      ? '<rect x="' + (px(0) - 30) + '" y="' + (OY - 30) + '" width="' + (10 * UNIT + 60) + '" height="60" fill="transparent"/>'
      : '<rect x="' + (OX - 30) + '" y="' + (py(10) - 30) + '" width="60" height="' + (10 * UNIT + 60) + '" fill="transparent"/>';
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="0"'
      + ' aria-valuemax="10" aria-valuenow="0" style="cursor:grab">'
      + track + '<circle r="11" fill="' + colour + '" stroke="#fff" stroke-width="3"/></g>';
  }

  /** One engine .stepper unit: an axis name, a minus, the value and a plus. */
  function stepperUnit(prefix, axis, label) {
    return '<div class="unit" dir="ltr"><bdi class="math var" dir="ltr">' + axis + '</bdi>'
      + '<button type="button" id="' + prefix + axis + 'Minus" data-axis="' + axis + '" data-delta="-1" aria-label="' + label + ': פחות אחד">−</button>'
      + '<bdi class="var math" dir="ltr" data-value="' + axis + '" aria-live="polite">0</bdi>'
      + '<button type="button" id="' + prefix + axis + 'Plus" data-axis="' + axis + '" data-delta="1" aria-label="' + label + ': ועוד אחד">+</button></div>';
  }

  function introArt() {
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="340" dir="ltr" role="img" aria-hidden="true">'
      + grid() + route(3, 4, PAL.dark) + dot(3, 4, PAL.main, 9) + haloText(px(3) + 14, py(4) - 12, '(3, 4)', PAL.main, 'start')
      + '</svg>';
  }

  /* ---------- step 1: place the point (6, 3) ---------- */
  function markScene(ctx) {
    var gx = 0, gy = 0, done = false;
    ctx.draw(grid() + pointHandle('markPt', 'הנקודה על הגרף; החצים מזיזים אותה', PAL.main));
    var handle = ctx.el('markPt');
    var pad = ctx.extra('<div class="stepper" style="align-self:stretch">'
      + stepperUnit('mark', 'x', 'שיעור x') + stepperUnit('mark', 'y', 'שיעור y') + '</div>');
    ctx.register('markPad', pad);

    function setPoint(nx, ny, acted) {
      gx = clamp(nx, 0, 10);
      gy = clamp(ny, 0, 10);
      handle.setAttribute('transform', 'translate(' + px(gx) + ' ' + py(gy) + ')');
      handle.setAttribute('aria-label', 'הנקודה ' + m(pair(gx, gy)) + '; החצים מזיזים אותה על הגרף');
      pad.querySelector('[data-value="x"]').textContent = num(gx);
      pad.querySelector('[data-value="y"]').textContent = num(gy);
      ctx.caption('המטרה ' + m('(6, 3)') + ' · הנקודה שלך ' + m(pair(gx, gy)));
      if (gx === 6 && gy === 3) {
        ctx.note('נכון! ' + m('6') + ' ימינה ואז ' + m('3') + ' למעלה. זה הזוג ' + m('(6, 3)') + '.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(16); ctx.solved(); }
      } else if (gx === 3 && gy === 6) {
        ctx.note('החלפת בין ' + m('x') + ' ל־' + m('y') + '. בזוג ' + m('(6, 3)') + ' ה־' + m('6') + ' הוא ה־' + m('x') + ': קודם ימינה, אחר כך למעלה.');
      } else if (gx === 0 || gy === 0) {
        ctx.note(acted ? 'אחת הקואורדינטות היא ' + m('0') + ': הנקודה יושבת על ציר. הזז גם את השנייה.'
          : 'מתחילים מהראשית ' + m('(0, 0)') + '. כל משבצת היא יחידה אחת.');
      } else {
        ctx.note('עוד לא. יש לך ' + m('x = ' + gx) + ' ו־' + m('y = ' + gy) + '.');
      }
    }
    pad.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = Number(b.getAttribute('data-delta'));
        if (b.getAttribute('data-axis') === 'x') setPoint(gx + d, gy, true); else setPoint(gx, gy + d, true);
      });
    });
    handle.addEventListener('keydown', function (e) {
      var dx = 0, dy = 0;
      if (e.key === 'ArrowLeft') dx = -1;
      else if (e.key === 'ArrowRight') dx = 1;
      else if (e.key === 'ArrowUp') dy = 1;
      else if (e.key === 'ArrowDown') dy = -1;
      else if (e.key === 'Home') { e.preventDefault(); setPoint(0, 0, true); return; }
      else return;
      e.preventDefault();
      setPoint(gx + dx, gy + dy, true);
    });
    ctx.drag(handle, {
      move: function (x, y) { setPoint(Math.round((x - OX) / UNIT), Math.round((OY - y) / UNIT), false); },
      end: function () { setPoint(gx, gy, true); }
    });
    setPoint(0, 0, false);
  }

  /* ---------- step 3: read the point (4, 7) ---------- */
  function readScene(ctx) {
    var gx = 0, gy = 0, done = false;
    ctx.draw(grid() + dot(4, 7, PAL.warm, 9) + haloText(px(4) + 16, py(7) - 10, 'P', ORANGE, 'start')
      + sliderHandle('readX', 'x', 'שיעור x של הנקודה; החצים מזיזים לאורך הציר האופקי', PAL.main)
      + sliderHandle('readY', 'y', 'שיעור y של הנקודה; החצים מזיזים לאורך הציר האנכי', PAL.dark));
    var hx = ctx.el('readX'), hy = ctx.el('readY');
    var pad = ctx.extra('<div class="stepper" style="align-self:stretch">'
      + stepperUnit('read', 'x', 'שיעור x') + stepperUnit('read', 'y', 'שיעור y') + '</div>');
    ctx.register('readPad', pad);

    function setGuess(nx, ny) {
      gx = clamp(nx, 0, 10);
      gy = clamp(ny, 0, 10);
      hx.setAttribute('transform', 'translate(' + px(gx) + ' ' + OY + ')');
      hy.setAttribute('transform', 'translate(' + OX + ' ' + py(gy) + ')');
      hx.setAttribute('aria-valuenow', gx);
      hx.setAttribute('aria-valuetext', m('x = ' + gx));
      hy.setAttribute('aria-valuenow', gy);
      hy.setAttribute('aria-valuetext', m('y = ' + gy));
      pad.querySelector('[data-value="x"]').textContent = num(gx);
      pad.querySelector('[data-value="y"]').textContent = num(gy);
      ctx.caption('הזוג שבחרת ' + m(pair(gx, gy)));
      if (!done) ctx.note('בחר את שני השיעורים של הנקודה ' + m('P') + ' ולחץ על בדוק.');
    }
    function check() {
      if (gx === 4 && gy === 7) {
        ctx.note('נכון! ' + m('P') + ' נמצאת ' + m('4') + ' צעדים ימינה ו־' + m('7') + ' צעדים למעלה: ' + m('(4, 7)') + '.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(16); ctx.solved(); }
      } else if (gx === 7 && gy === 4) {
        ctx.sfx('error');
        ctx.note('ספרת ' + m('7') + ' על הציר האופקי, אבל ' + m('7') + ' הוא ה־' + m('y') + '. ה־' + m('x') + ' הוא ' + m('4') + ', והגובה ' + m('7') + '.');
      } else if (Math.abs(gx - 4) <= 1 && Math.abs(gy - 7) <= 1) {
        ctx.sfx('error');
        ctx.note('קרוב! ספירה מהנקודה השכנה: מתחילים לספור מ־' + m('0') + ' בראשית, לא מהקו הראשון שאחריה.');
      } else {
        ctx.sfx('error');
        ctx.note('עוד לא. בחרת ' + m(pair(gx, gy)) + '. קרא קודם לאורך הציר האופקי, ואחר כך לאורך הציר האנכי.');
      }
    }
    ctx.button('בדוק', check, { id: 'readCheck', target: 'readCheck' });
    pad.querySelectorAll('[data-delta]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = Number(b.getAttribute('data-delta'));
        if (b.getAttribute('data-axis') === 'x') setGuess(gx + d, gy); else setGuess(gx, gy + d);
      });
    });
    function keyOn(handle, axis) {
      handle.addEventListener('keydown', function (e) {
        var d = 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = 1;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -1;
        else if (e.key === 'Home') { e.preventDefault(); setGuess(axis === 'x' ? 0 : gx, axis === 'x' ? gy : 0); return; }
        else return;
        e.preventDefault();
        setGuess(axis === 'x' ? gx + d : gx, axis === 'x' ? gy : gy + d);
      });
    }
    keyOn(hx, 'x');
    keyOn(hy, 'y');
    ctx.drag(hx, {
      move: function (x) { setGuess(Math.round((x - OX) / UNIT), gy); },
      end: function () { setGuess(gx, gy); }
    });
    ctx.drag(hy, {
      move: function (x, y) { setGuess(gx, Math.round((OY - y) / UNIT)); },
      end: function () { setGuess(gx, gy); }
    });
    setGuess(0, 0);
  }

  /* ---------- step 5: complete the rectangle ---------- */
  function rectangleScene(ctx) {
    var pts = [{ x: 2, y: 3 }, { x: 5, y: 6 }];
    var sel = 0, done = false;

    function isCorner(p) { return (p.x === 1 && p.y === 4) || (p.x === 6 && p.y === 1); }
    function onGiven(p) { return (p.x === 1 && p.y === 1) || (p.x === 6 && p.y === 4); }

    ctx.draw(grid()
      + '<rect id="rectFill" x="' + px(1) + '" y="' + py(4) + '" width="' + (5 * UNIT) + '" height="' + (3 * UNIT)
      + '" fill="' + PAL.goodSoft + '" stroke="' + PAL.good + '" stroke-width="2.5" opacity="0"/>'
      + dot(1, 1, PAL.ink, 8) + haloText(px(1) + 10, py(1) - 10, '(1, 1)', PAL.ink, 'start')
      + dot(6, 4, PAL.ink, 8) + haloText(px(6) + 10, py(4) - 10, '(6, 4)', PAL.ink, 'start')
      + pointHandle('cornerA', 'קודקוד א של המלבן; החצים מזיזים אותו', PAL.main)
      + pointHandle('cornerB', 'קודקוד ב של המלבן; החצים מזיזים אותו', ORANGE));
    var ha = ctx.el('cornerA'), hb = ctx.el('cornerB');
    var pad = ctx.extra('<div style="align-self:stretch;display:flex;flex-direction:column;gap:8px">'
      + '<div style="display:flex;gap:8px;justify-content:center">'
      + '<button type="button" id="pickA" data-pick="0" aria-pressed="true" style="min-height:44px;min-width:44px;padding:8px 16px;border-radius:12px;border:3px solid ' + PAL.main + ';background:' + PAL.soft + ';color:' + PAL.dark + ';font-weight:700">קודקוד א</button>'
      + '<button type="button" id="pickB" data-pick="1" aria-pressed="false" style="min-height:44px;min-width:44px;padding:8px 16px;border-radius:12px;border:1.5px solid ' + PAL.line + ';background:#fff;color:' + PAL.ink + ';font-weight:700">קודקוד ב</button></div>'
      + '<div style="display:flex;gap:8px;justify-content:center">'
      + [['Left', '←', 'שמאלה'], ['Right', '→', 'ימינה'], ['Up', '↑', 'למעלה'], ['Down', '↓', 'למטה']].map(function (e) {
        return '<button type="button" id="cornerMove' + e[0] + '" data-move="' + e[0] + '" aria-label="הזז את הקודקוד הנבחר ' + e[2]
          + '" style="min-height:44px;min-width:44px;width:52px;border:2px solid ' + PAL.main + ';border-radius:12px;background:'
          + PAL.soft + ';color:' + PAL.dark + ';font-size:21px">' + e[1] + '</button>';
      }).join('') + '</div></div>');
    ctx.register('cornerPad', pad);

    function render() {
      var handles = [ha, hb];
      var i;
      for (i = 0; i < 2; i++) {
        handles[i].setAttribute('transform', 'translate(' + px(pts[i].x) + ' ' + py(pts[i].y) + ')');
        handles[i].setAttribute('aria-label', 'קודקוד ' + (i ? 'ב' : 'א') + ' ' + m(pair(pts[i].x, pts[i].y)) + '; החצים מזיזים אותו');
      }
      var p0 = pts[0], p1 = pts[1];
      var ok = isCorner(p0) && isCorner(p1);
      ctx.el('rectFill').setAttribute('opacity', ok ? '1' : '0');
      if (ok) {
        ctx.caption('השטח ' + m('5 × 3 = 15'));
        ctx.note('מלבן שלם! הרוחב ' + m('6 − 1 = 5') + ', הגובה ' + m('4 − 1 = 3') + ', והשטח ' + m('5 × 3 = 15') + '.', 'good');
        if (!done) { done = true; ctx.sfx('correct'); ctx.burst(16); ctx.solved(); }
      } else {
        ctx.caption('שני קודקודים חסרים · ' + m('(1, 1)') + ' ו־' + m('(6, 4)') + ' כבר מסומנים');
        if (p0.x === p1.x || p0.y === p1.y) {
          ctx.note('שני הקודקודים על אותו קו — זה עדיין לא מלבן. אחד צריך להיות מעל ' + m('(1, 1)') + ', והשני מתחת ל־' + m('(6, 4)') + '.');
        } else if (onGiven(p0) || onGiven(p1)) {
          ctx.note('אחד הקודקודים יושב על קודקוד קיים. הזז אותו לפינה שעוד פנויה.');
        } else if (p0.x === 1 || p1.x === 1 || p0.x === 6 || p1.x === 6) {
          ctx.note('קודקוד על אותו קו אנכי כמו קודקוד קיים, אבל זה עדיין לא מלבן: הוא צריך להיות בדיוק באותו גובה כמו הקודקוד שממול.');
        } else if (p0.y === 1 || p1.y === 1 || p0.y === 4 || p1.y === 4) {
          ctx.note('קודקוד על אותו קו אופקי כמו קודקוד קיים, אבל זה עדיין לא מלבן: הוא צריך להיות ישר מעל או ישר מתחת לקודקוד הקיים.');
        } else {
          ctx.note('עוד לא מלבן. כל קודקוד חסר משלים פינה: אחד באותו גובה כמו ' + m('(6, 4)') + ', ואחד באותו גובה כמו ' + m('(1, 1)') + '.');
        }
      }
    }
    function setCorner(i, nx, ny) {
      pts[i].x = clamp(nx, 0, 10);
      pts[i].y = clamp(ny, 0, 10);
      render();
    }
    function moveSel(key) {
      var dx = key === 'Left' ? -1 : key === 'Right' ? 1 : 0;
      var dy = key === 'Down' ? -1 : key === 'Up' ? 1 : 0;
      setCorner(sel, pts[sel].x + dx, pts[sel].y + dy);
    }
    function select(i) {
      sel = i;
      pad.querySelectorAll('[data-pick]').forEach(function (b) {
        var on = Number(b.getAttribute('data-pick')) === i;
        b.setAttribute('aria-pressed', String(on));
        b.style.border = on ? '3px solid ' + PAL.main : '1.5px solid ' + PAL.line;
        b.style.background = on ? PAL.soft : '#fff';
      });
    }
    pad.querySelectorAll('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () { select(Number(b.getAttribute('data-pick'))); });
    });
    pad.querySelectorAll('[data-move]').forEach(function (b) {
      b.addEventListener('click', function () { moveSel(b.getAttribute('data-move')); });
    });
    [ha, hb].forEach(function (handle, i) {
      handle.addEventListener('keydown', function (e) {
        var dx = 0, dy = 0;
        if (e.key === 'ArrowLeft') dx = -1;
        else if (e.key === 'ArrowRight') dx = 1;
        else if (e.key === 'ArrowUp') dy = 1;
        else if (e.key === 'ArrowDown') dy = -1;
        else return;
        e.preventDefault();
        select(i);
        setCorner(i, pts[i].x + dx, pts[i].y + dy);
      });
      ctx.drag(handle, {
        start: function () { select(i); },
        move: function (x, y) { setCorner(i, Math.round((x - OX) / UNIT), Math.round((OY - y) / UNIT)); },
        end: function () { render(); }
      });
    });
    render();
  }

  /* ---------- pictures for the quizzes ---------- */
  function tablePicture(ctx) {
    ctx.draw(grid()
      + dot(2, 5, PAL.main, 8) + haloText(px(2) + 13, py(5) - 10, 'A', PAL.main, 'start')
      + dot(5, 2, ORANGE, 8) + haloText(px(5) + 13, py(2) - 10, 'B', ORANGE, 'start')
      + dot(2, 0, C3, 8) + haloText(px(2) - 12, py(0) - 9, 'C', C3, 'end')
      + dot(0, 5, C4, 8) + haloText(px(0) + 13, py(5) + 5, 'D', C4, 'start'));
    ctx.extra('<div style="display:flex;justify-content:center"><div class="sceneStrip"'
      + ' style="grid-template-columns:1fr 1fr;min-width:150px"><b>' + m('x') + '</b><b>' + m('y') + '</b>'
      + '<span class="math">2</span><span class="math">5</span></div></div>');
  }
  function rectangleQuiz(ctx) {
    ctx.draw(grid()
      + '<polyline points="' + px(0) + ',' + OY + ' ' + px(5) + ',' + OY + ' ' + px(5) + ',' + py(3)
      + '" fill="none" stroke="' + PAL.main + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<polyline points="' + px(0) + ',' + OY + ' ' + px(0) + ',' + py(3) + ' ' + px(5) + ',' + py(3)
      + '" fill="none" stroke="' + PAL.main + '" stroke-width="2" stroke-dasharray="6 5" stroke-linejoin="round"/>'
      + dot(0, 0, PAL.main, 7) + haloText(px(0) + 10, py(0) - 10, '(0, 0)', PAL.ink, 'start')
      + dot(5, 0, PAL.main, 7) + haloText(px(5) - 12, py(0) - 10, '(5, 0)', PAL.ink, 'end')
      + dot(5, 3, PAL.main, 7) + haloText(px(5) - 12, py(3) - 10, '(5, 3)', PAL.ink, 'end'));
  }
  function movePicture(ctx) {
    ctx.draw(grid()
      + '<line x1="' + px(3) + '" y1="' + py(2) + '" x2="' + px(3) + '" y2="' + (py(6) + 12) + '" stroke="' + ORANGE + '" stroke-width="2.5" stroke-dasharray="6 4"/>'
      + '<path d="M' + (px(3) - 7) + ' ' + (py(6) + 14) + ' L' + px(3) + ' ' + (py(6) - 1) + ' L' + (px(3) + 7) + ' ' + (py(6) + 14) + ' Z" fill="' + ORANGE + '"/>'
      + dot(3, 2, PAL.main, 8) + haloText(px(3) + 12, py(2) + 5, 'A(3, 2)', PAL.main, 'start')
      + dot(3, 6, ORANGE, 8) + haloText(px(3) + 12, py(6) + 5, 'B(3, 6)', ORANGE, 'start'));
  }

  var steps = [
    {
      mode: 'intro',
      tA: 'נקודות על הגרף',
      sub: 'זוג סדור מוביל לנקודה: קודם ימינה, אחר כך למעלה.',
      tip: 'שלום, אני אליהו. היום נלמד לסמן נקודות על הגרף. קודם הולכים ימינה על ' + m('x') + ', אחר כך למעלה על ' + m('y') + '.',
      emoji: '📍',
      eq: m('(x, y)'),
      note: 'הנקודה הכחולה היא ' + m('(3, 4)') + ': ' + m('3') + ' צעדים ימינה מהראשית, ואז ' + m('4') + ' צעדים למעלה.',
      art: introArt(),
      cue: 'מוכן לסמן נקודות?',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'מסמנים נקודה',
      sub: 'מקם את הנקודה על ' + m('(6, 3)') + '. אפשר בגרירה, בכפתורים או בחיצים.',
      tip: 'בזוג הסדור קודם ה־' + m('x') + ': כמה ימינה. אחר כך ה־' + m('y') + ': כמה למעלה.',
      cue: 'מקם את הנקודה על ' + m('(6, 3)'),
      cueDone: 'הנקודה במקום. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף עם ציר אופקי וציר אנכי מ־' + m('0') + ' עד ' + m('10') + ', ונקודה כחולה שאפשר להזיז על הגרף',
      nudge: { target: 'markPad', text: 'הזז את הנקודה בכפתורים או בחיצים עד ' + m('(6, 3)') + '.' },
      setup: markScene
    },
    {
      mode: 'quiz',
      tA: 'מטבלה לגרף',
      sub: 'בטבלה ' + m('x = 2') + ' ו־' + m('y = 5') + '. איזו נקודה בגרף מתאימה?',
      tip: 'בטבלה קודם ה־' + m('x') + ': שני צעדים ימינה. אחר כך ה־' + m('y') + ': חמישה צעדים למעלה.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף מ־' + m('0') + ' עד ' + m('10') + ' עם ארבע נקודות מסומנות: ' + m('A') + ', ' + m('B') + ', ' + m('C') + ' ו־' + m('D'),
      setup: tablePicture,
      win: 'נכון. הזוג ' + m('(2, 5)') + ' הוא שני צעדים ימינה וחמישה למעלה.',
      wrongSay: 'בדוק אצל כל נקודה: כמה ימינה וכמה למעלה?',
      opts: [
        { t: 'הנקודה ' + m('A'), c: true, f: 'נכון: ' + m('2') + ' צעדים ימינה ואז ' + m('5') + ' צעדים למעלה. זה הזוג ' + m('(2, 5)') + '.' },
        { t: 'הנקודה ' + m('B'), f: 'הסדר התהפך: ' + m('B') + ' היא ' + m('(5, 2)') + ', כלומר ' + m('5') + ' ימינה ורק ' + m('2') + ' למעלה.' },
        { t: 'הנקודה ' + m('C'), f: 'עצרת על הציר האופקי: ' + m('C') + ' היא ' + m('(2, 0)') + ', כי לא עלית למעלה בכלל.' },
        { t: 'הנקודה ' + m('D'), f: 'עלית למעלה בלי לזוז ימינה: ' + m('D') + ' היא ' + m('(0, 5)') + ', על הציר האנכי.' }
      ],
      hints: [
        'בטבלה כתוב קודם ' + m('x = 2') + '. זה המרחק ימינה מהציר האנכי.',
        'אחר כך ' + m('y = 5') + '. זה המרחק למעלה מהציר האופקי.',
        'חפש נקודה שני צעדים מימין לציר האנכי וחמישה צעדים מעל הציר האופקי.'
      ]
    },
    {
      mode: 'scene',
      tA: 'קוראים נקודה',
      sub: 'הנקודה ' + m('P') + ' מסומנת. קרא את הזוג שלה, בכפתורים, בגרירה או בחיצים, ולחץ על בדוק.',
      tip: 'קרא קודם לאורך הציר האופקי: כמה צעדים ימינה. אחר כך לאורך הציר האנכי: כמה צעדים למעלה.',
      cue: 'קרא את הזוג של ' + m('P') + ' ולחץ על בדוק',
      cueDone: 'קראת את הזוג נכון. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף מ־' + m('0') + ' עד ' + m('10') + ' בשני הצירים, נקודה מסומנת, וידית על כל ציר לבחירת השיעורים',
      nudge: { target: 'readPad', text: 'בחר את השיעור האופקי ואת השיעור האנכי בכפתורים או בחיצים, ואז לחץ על בדוק.' },
      setup: readScene
    },
    {
      mode: 'quiz',
      tA: 'הקודקוד הרביעי של המלבן',
      sub: 'שלושה קודקודים של מלבן הם ' + m('(0, 0)') + ', ' + m('(5, 0)') + ' ו־' + m('(5, 3)') + '. מה הקודקוד הרביעי?',
      tip: 'במלבן כל קודקוד משלים פינה. מצא את הגובה ואת הרוחב שלו.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף עם שלושה קודקודים של מלבן ושתי צלעות מלאות, וצלעות מקווקוות שמראות איפה הקודקוד הרביעי',
      setup: rectangleQuiz,
      win: 'נכון. הרביעי משלים את המלבן מעל הראשית, בגובה ' + m('3') + '.',
      wrongSay: 'במלבן שתי שורות באותו גובה ושתי עמודות באותו רוחב.',
      opts: [
        { t: m('(3, 0)'), f: 'הקודקוד הזה על הציר האופקי. הרביעי צריך להיות מעל הראשית, בגובה של ' + m('(5, 3)') + '.' },
        { t: m('(0, 5)'), f: 'הגובה התחלף: ' + m('5') + ' הוא הרוחב, ו־' + m('3') + ' הוא הגובה. הרביעי צריך להיות בגובה ' + m('3') + '.' },
        { t: m('(0, 3)'), c: true, f: 'נכון: ישר מעל ' + m('(0, 0)') + ', באותו גובה כמו ' + m('(5, 3)') + '.' },
        { t: m('(5, 5)'), f: 'הקודקוד הזה יושב מעל ' + m('(5, 3)') + ', ולא בצד שמאל. הרביעי צריך להיות מעל הראשית.' }
      ],
      hints: [
        'הרביעי צריך להיות מעל הראשית ' + m('(0, 0)') + '.',
        'הגובה שלו הוא כמו של ' + m('(5, 3)') + ', כלומר ' + m('y = 3') + '.',
        'מעל הראשית, בגובה ' + m('3') + ': ' + m('(0, 3)') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'משלימים מלבן',
      sub: 'שני קודקודים של המלבן הם ' + m('(1, 1)') + ' ו־' + m('(6, 4)') + '. מקם את שני הקודקודים החסרים: בכפתורים, בגרירה או בחיצים.',
      tip: 'כל קודקוד חסר משלים פינה. אחד גבוה, באותו גובה כמו ' + m('(6, 4)') + ', ואחד נמוך, באותו גובה כמו ' + m('(1, 1)') + '.',
      cue: 'מקם את שני הקודקודים החסרים',
      cueDone: 'המלבן שלם. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף עם שני קודקודים מסומנים, שני קודקודים שאפשר להזיז להשלמת מלבן, וכפתורי בחירה והזזה',
      nudge: { target: 'cornerPad', text: 'בחר קודקוד והזז אותו בכפתורי החצים או בחיצים במקלדת.' },
      setup: rectangleScene
    },
    {
      mode: 'quiz',
      tA: 'איזו נקודה על הציר האנכי?',
      sub: 'בחר את הנקודה שנמצאת על הציר האנכי.',
      tip: 'על הציר האנכי הנקודה לא זזה ימינה או שמאלה.',
      btn: 'המשך ←',
      win: 'נכון. על הציר האנכי ' + m('x = 0') + '.',
      wrongSay: 'איזה שיעור חייב להיות אפס על הציר האנכי?',
      opts: [
        { t: m('(6, 0)'), f: 'זה הזוג ההפוך: ' + m('(6, 0)') + ' נמצאת על הציר האופקי, כי שם ' + m('y = 0') + '.' },
        { t: m('(6, 6)'), f: 'שני השיעורים חיוביים, ולכן הנקודה בתוך הרביע הראשון ולא על שום ציר.' },
        { t: m('(1, 6)'), f: 'רק שיעור אחד צריך להיות אפס. ' + m('x = 1') + ' כבר מזיז את הנקודה ימינה, מחוץ לציר.' },
        { t: m('(0, 6)'), c: true, f: 'נכון: ' + m('x = 0') + ' — לא זזים ימינה — ו־' + m('6') + ' למעלה על הציר האנכי.' }
      ],
      hints: [
        'הציר האנכי הוא הציר של ' + m('y') + '.',
        'נקודה עליו לא זזה ימינה או שמאלה. מהו ה־' + m('x') + ' שלה?',
        'ה־' + m('x') + ' צריך להיות ' + m('0') + '.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'מה קרה לנקודה?',
      sub: 'הנקודה ' + m('(3, 2)') + ' זזה אל ' + m('(3, 6)') + '. מה קרה?',
      tip: 'השווה את שני הזוגות: איזה מספר השתנה, ואיזה נשאר.',
      btn: 'לסיכום ←',
      aspect: [W, H],
      alt: 'גרף עם נקודה בתחתית וחץ מקווקו שעולה ממנה ארבע יחידות אל נקודה גבוהה יותר',
      setup: movePicture,
      win: 'נכון. שינוי ב־' + m('y') + ' לבדו מזיז את הנקודה למעלה או למטה.',
      wrongSay: 'השווה את שני הזוגות: מה השתנה ומה נשאר?',
      opts: [
        { t: 'x גדל ב־' + m('4'), f: 'ה־' + m('x') + ' הוא המספר הראשון, והוא נשאר ' + m('3') + '. דווקא ה־' + m('y') + ' גדל.' },
        { t: 'y גדל ב־' + m('4') + ' ו־' + m('x') + ' לא השתנה — הנקודה עלתה', c: true, f: 'נכון: ' + m('6 − 2 = 4') + ' למעלה, והמספר הראשון נשאר ' + m('3') + '.' },
        { t: 'שתי הקואורדינטות גדלו', f: 'רק ה־' + m('y') + ' גדל. ה־' + m('x') + ' נשאר ' + m('3') + ' בשני הזוגות.' },
        { t: 'הנקודה ירדה', f: 'הגובה עלה מ־' + m('2') + ' ל־' + m('6') + '. ירידה הייתה מקטינה את ה־' + m('y') + '.' }
      ],
      hints: [
        'השווה את שני הזוגות: מה השתנה ומה נשאר אותו דבר?',
        'המספר הראשון נשאר ' + m('3') + '. המספר השני עלה מ־' + m('2') + ' ל־' + m('6') + '.',
        'עלייה של ' + m('4') + ' ב־' + m('y') + ' בלבד.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת את נקודות על הגרף',
      sub: 'זוג סדור הוא הוראה: קודם ימינה, אחר כך למעלה.',
      tip: 'כל הכבוד. בכל נקודה קוראים קודם את ' + m('x') + ' ואחר כך את ' + m('y') + '.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'החוק שלקחת איתך:',
      formula: m('(x, y)') + ' · על הציר האופקי ' + m('(x, 0)') + ' · על הציר האנכי ' + m('(0, y)')
    }
  ];

  window.NoamGame.boot({
    slug: 'nekkudot-bagraf',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'מטבלה לנקודה', math: '(2, 5)' },
      { step: 4, name: 'השלמת מלבן', math: '(0, 3)' },
      { step: 6, name: 'נקודה על ציר', math: '(0, 6)' },
      { step: 7, name: 'תיאור תנועה', math: '(3, 2) → (3, 6)' }
    ],
    bonus: {
      label: 'מכונת הנקודות 📍',
      closeLabel: 'סגור את המכונה',
      hint: 'קבל נקודה אקראית על הגרף וקרא את הזוג הסדור שלה.',
      setup: function (box, ctx) {
        var S = 30, ox = 26, oy = 224;
        var mode = 'read', tx = 3, ty = 4, gx = 0, gy = 0;

        function X(v) { return ox + S * v; }
        function Y(v) { return oy - S * v; }
        function miniGrid() {
          var html = '<rect x="' + X(0) + '" y="' + Y(6) + '" width="' + (6 * S) + '" height="' + (6 * S)
            + '" fill="#fff" stroke="' + PAL.line + '" stroke-width="1"/>';
          for (var k = 1; k < 6; k++) {
            html += '<line x1="' + X(k) + '" y1="' + Y(6) + '" x2="' + X(k) + '" y2="' + Y(0) + '" stroke="' + PAL.line + '" stroke-width="0.7"/>'
              + '<line x1="' + X(0) + '" y1="' + Y(k) + '" x2="' + X(6) + '" y2="' + Y(k) + '" stroke="' + PAL.line + '" stroke-width="0.7"/>';
          }
          html += '<line x1="' + (X(0) - 6) + '" y1="' + Y(0) + '" x2="' + (X(6) + 10) + '" y2="' + Y(0) + '" stroke="' + PAL.ink + '" stroke-width="1.8"/>'
            + '<line x1="' + X(0) + '" y1="' + (Y(0) + 6) + '" x2="' + X(0) + '" y2="' + (Y(6) - 10) + '" stroke="' + PAL.ink + '" stroke-width="1.8"/>';
          for (k = 0; k <= 6; k++) {
            html += svgText(X(k), Y(0) + 14, num(k), 9.5, MUTED) + svgText(X(0) - 7, Y(k) + 3, num(k), 9.5, MUTED, 'end');
          }
          return html + svgText(X(6) + 16, Y(0) + 4, 'x', 12, PAL.ink) + svgText(X(0) + 8, Y(6) - 6, 'y', 12, PAL.ink, 'start');
        }

        box.innerHTML = '<div class="bTitle">מכונת הנקודות</div>'
          + '<div class="bSub" data-sub></div>'
          + '<svg data-map viewBox="0 0 250 250" dir="ltr" role="img" aria-label="נקודה אקראית על גרף קטן"'
          + ' style="width:100%;max-width:250px;align-self:center;display:block"></svg>'
          + '<div class="bChip" data-chip dir="ltr">(0, 0)</div>'
          + '<div class="stepper">' + stepperUnit('bonus', 'x', 'שיעור x') + stepperUnit('bonus', 'y', 'שיעור y') + '</div>'
          + '<div class="bForms" data-forms dir="ltr" hidden></div>'
          + '<div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check>בדוק</button>'
          + '<button type="button" class="bDice" data-roll>🎲 נקודה חדשה</button>';
        var map = box.querySelector('[data-map]');
        var chip = box.querySelector('[data-chip]');
        var sub = box.querySelector('[data-sub]');
        var forms = box.querySelector('[data-forms]');
        var ok = box.querySelector('[data-ok]');

        function draw() {
          var bx = mode === 'read' ? tx : gx;
          var by = mode === 'read' ? ty : gy;
          map.innerHTML = miniGrid() + '<circle cx="' + X(bx) + '" cy="' + Y(by) + '" r="7" fill="' + PAL.main
            + '" stroke="#fff" stroke-width="2.5"/>';
          chip.textContent = mode === 'read' ? pair(gx, gy) : pair(tx, ty);
          sub.textContent = mode === 'read'
            ? 'הנקודה מסומנת על הגרף. מהו הזוג הסדור שלה?'
            : 'הזוג שמופיע למעלה צריך להיות על הגרף. הזז את הנקודה למקום שלו.';
          box.querySelector('[data-value="x"]').textContent = num(gx);
          box.querySelector('[data-value="y"]').textContent = num(gy);
          ok.hidden = true;
          forms.hidden = true;
        }
        function roll() {
          mode = Math.random() < 0.5 ? 'read' : 'place';
          tx = Math.floor(Math.random() * 7);
          ty = Math.floor(Math.random() * 7);
          if (tx === 0 && ty === 0) tx = 2;
          gx = 0;
          gy = 0;
          draw();
        }
        box.querySelectorAll('[data-delta]').forEach(function (b) {
          b.addEventListener('click', function () {
            var d = Number(b.getAttribute('data-delta'));
            if (b.getAttribute('data-axis') === 'x') gx = clamp(gx + d, 0, 6); else gy = clamp(gy + d, 0, 6);
            ctx.sfx('click');
            draw();
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var good = gx === tx && gy === ty;
          ok.hidden = false;
          ok.style.color = good ? PAL.good : '#b91c1c';
          ok.innerHTML = good
            ? 'נכון! <bdi class="math" dir="ltr">' + pair(tx, ty) + '</bdi>'
            : (mode === 'read' ? 'עוד לא. קרא קודם את השיעור האופקי, ואחר כך את האנכי.' : 'עוד לא. ספור את הצעדים ימינה ואת הצעדים למעלה.');
          forms.hidden = !good;
          if (good) forms.innerHTML = '<div>' + pair(tx, ty) + '</div>';
          ctx.sfx(good ? 'correct' : 'error');
        });
        box.querySelector('[data-roll]').addEventListener('click', function () {
          ctx.sfx('click');
          roll();
        });
        roll();
      }
    }
  });
}());
