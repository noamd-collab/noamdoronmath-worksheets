/**
 * קצב השתנות — an engine game.
 *
 * The idea: rate of change = the change in the output divided by the change in
 * the input. A table, a straight graph and a broken graph all answer to the same
 * division, and the sign tells whether the quantity goes up or down.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var INK = P.ink, MAIN = P.main, SOFT = P.soft, LINE = P.line;
  var WARM = '#f59e0b', WARM_SOFT = '#fdf0d8', GOOD = '#1d7a46', MUTED = '#64748b', RED = '#c2410c';
  var W = 402, H = 300;
  var MINUS = '\u2212';
  var FONT = 'Secular One, sans-serif';

  function num(n) {
    var r = Math.round(n * 100) / 100;
    return r < 0 ? MINUS + (-r) : String(r);
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt(dy, dx) {
    var v = dy / dx;
    var r2 = Math.round(v * 100) / 100;
    var exact = Math.abs(r2 - v) < 1e-9;
    return { text: num(r2), exact: exact, eq: exact ? ' = ' : ' \u2248 ' };
  }

  var CSS = '<style>'
    + '.rcb{font:inherit;font-weight:800;border:2px solid ' + LINE + ';background:#fff;color:' + INK
    + ';border-radius:12px;padding:6px 14px;cursor:pointer;min-height:44px;min-width:44px}'
    + '.rcb[aria-pressed="true"]{background:' + SOFT + ';border-color:' + MAIN + '}'
    + '.rcb:focus-visible,.rcv:focus-visible{outline:3px solid ' + WARM + ';outline-offset:2px}'
    + '.rcv{display:inline-block;min-width:44px;min-height:44px;line-height:44px;text-align:center;border:2px solid '
    + LINE + ';border-radius:12px;background:#fff;font-family:' + FONT + ';font-size:20px;color:' + MAIN + '}'
    + '.rcrow{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:10px}'
    + '</style>';

  function bt(label, attrs, aria) {
    return '<button type="button" class="rcb" ' + attrs + (aria ? ' aria-label="' + aria + '"' : '') + '>' + label + '</button>';
  }
  function cell(label, key, color) {
    return '<div><b>' + label + '</b><span class="math" data-v="' + key + '" style="color:' + color + '">0</span></div>';
  }
  function mt(text) { return '<span class="math">' + text + '</span>'; }

  /* ---------- a table drawn as a picture (scene 2, questions 1 and 2) ---------- */
  function tableSVG(rows, heads, sel, done) {
    var out = '<g direction="ltr" font-family="' + FONT + '" text-anchor="middle">';
    var top = 60, rh = 52, k;
    if (sel >= 0 && sel < rows.length - 1) {
      out += '<rect x="56" y="' + (top + rh * sel + rh / 2) + '" width="290" height="' + rh + '" rx="10" fill="' + WARM_SOFT + '" stroke="' + WARM + '" stroke-width="2.5"/>';
    }
    out += '<text x="130" y="42" font-size="15" fill="' + MUTED + '">' + heads[0] + '</text>'
      + '<text x="270" y="42" font-size="15" fill="' + MUTED + '">' + heads[1] + '</text>';
    for (k = 0; k < rows.length; k++) {
      var y = top + rh * k;
      out += '<rect x="60" y="' + y + '" width="140" height="' + rh + '" fill="none" stroke="' + LINE + '" stroke-width="2"/>'
        + '<rect x="200" y="' + y + '" width="140" height="' + rh + '" fill="none" stroke="' + LINE + '" stroke-width="2"/>'
        + '<text x="130" y="' + (y + 33) + '" font-size="22" fill="' + INK + '">' + num(rows[k][0]) + '</text>'
        + '<text x="270" y="' + (y + 33) + '" font-size="22" fill="' + MAIN + '">' + num(rows[k][1]) + '</text>';
    }
    if (done) {
      for (k = 0; k < done.length; k++) {
        if (done[k]) out += '<text x="372" y="' + (top + rh * k + rh + 7) + '" font-size="24" fill="' + GOOD + '">\u2713</text>';
      }
    }
    return out + '</g>';
  }
  function tablePicture(rows, heads) {
    return function (ctx) { ctx.draw(tableSVG(rows, heads, -1, null)); };
  }

  /* ---------- the broken graph (scene 4 and question 4) ---------- */
  var BG = [[0, 0], [2, 6], [4, 6], [7, 0]];
  function bx(x) { return 50 + 40 * x; }
  function by(y) { return 262 - 28 * y; }
  function graphSVG(sel, done) {
    var out = '', i;
    for (i = 0; i <= 8; i++) {
      out += '<line x1="' + bx(i) + '" y1="' + by(0) + '" x2="' + bx(i) + '" y2="' + by(8) + '" stroke="' + LINE + '" stroke-width="0.8" opacity=".7"/>'
        + '<line x1="' + bx(0) + '" y1="' + by(i) + '" x2="' + bx(8) + '" y2="' + by(i) + '" stroke="' + LINE + '" stroke-width="0.8" opacity=".7"/>';
    }
    out += '<line x1="' + bx(0) + '" y1="' + by(0) + '" x2="' + bx(8) + '" y2="' + by(0) + '" stroke="' + INK + '" stroke-width="1.8"/>'
      + '<line x1="' + bx(0) + '" y1="' + by(0) + '" x2="' + bx(0) + '" y2="' + by(8) + '" stroke="' + INK + '" stroke-width="1.8"/>'
      + '<g font-family="' + FONT + '" font-size="10" fill="' + MUTED + '" direction="ltr">';
    for (i = 0; i <= 8; i += 2) {
      out += '<text x="' + bx(i) + '" y="' + (by(0) + 14) + '" text-anchor="middle">' + i + '</text>'
        + (i > 0 ? '<text x="' + (bx(0) - 6) + '" y="' + (by(i) + 3.5) + '" text-anchor="end">' + i + '</text>' : '');
    }
    out += '</g>';
    for (i = 0; i < 3; i++) {
      var col = done && done[i] ? GOOD : (sel === i ? WARM : MAIN);
      out += '<g data-seg="' + i + '" style="cursor:pointer"><line x1="' + bx(BG[i][0]) + '" y1="' + by(BG[i][1]) + '" x2="' + bx(BG[i + 1][0]) + '" y2="' + by(BG[i + 1][1])
        + '" stroke="' + col + '" stroke-width="' + (sel === i ? 6 : 4) + '" stroke-linecap="round"/>'
        + '<line x1="' + bx(BG[i][0]) + '" y1="' + by(BG[i][1]) + '" x2="' + bx(BG[i + 1][0]) + '" y2="' + by(BG[i + 1][1]) + '" stroke="transparent" stroke-width="30"/></g>';
    }
    out += '<g data-seg="3"><line x1="' + bx(0) + '" y1="' + (by(0) + 24) + '" x2="' + bx(7) + '" y2="' + (by(0) + 24) + '" stroke="' + (done && done[3] ? GOOD : (sel === 3 ? WARM : LINE))
      + '" stroke-width="' + (sel === 3 ? 6 : 3) + '" stroke-dasharray="8 6" stroke-linecap="round"/></g>';
    for (i = 0; i < 4; i++) {
      out += '<circle cx="' + bx(BG[i][0]) + '" cy="' + by(BG[i][1]) + '" r="5.5" fill="' + INK + '" stroke="#fff" stroke-width="2"/>';
    }
    out += '<g font-family="' + FONT + '" font-size="12" fill="' + INK + '" direction="ltr" text-anchor="middle">'
      + '<text x="' + bx(2) + '" y="' + (by(6) - 9) + '">(2, 6)</text><text x="' + bx(4) + '" y="' + (by(6) - 9) + '">(4, 6)</text>'
      + '<text x="' + bx(7) + '" y="' + (by(0) - 9) + '">(7, 0)</text></g>';
    return out;
  }

  /* ---------- scene 1: two points on a growth graph ---------- */
  function growScene(ctx) {
    var pts = [{ x: 1, y: 5 }, { x: 6, y: 8 }];
    var done = false, sel = 0, which = 0, strip, pad;
    function gx(x) { return 44 + 32 * x; }
    function gy(y) { return 262 - 11 * y; }
    var g = '<style>#pA:focus-visible circle+circle,#pB:focus-visible circle+circle{stroke:' + WARM + ';stroke-width:5}#pA:focus-visible,#pB:focus-visible{outline:none}</style>';
    var i;
    for (i = 0; i <= 10; i++) {
      g += '<line x1="' + gx(i) + '" y1="' + gy(0) + '" x2="' + gx(i) + '" y2="' + gy(20) + '" stroke="' + LINE + '" stroke-width="0.8" opacity=".7"/>';
    }
    for (i = 0; i <= 20; i += 5) {
      g += '<line x1="' + gx(0) + '" y1="' + gy(i) + '" x2="' + gx(10) + '" y2="' + gy(i) + '" stroke="' + LINE + '" stroke-width="0.8" opacity=".7"/>';
    }
    g += '<line x1="' + gx(0) + '" y1="' + gy(0) + '" x2="' + gx(10) + '" y2="' + gy(0) + '" stroke="' + INK + '" stroke-width="1.8"/>'
      + '<line x1="' + gx(0) + '" y1="' + gy(0) + '" x2="' + gx(0) + '" y2="' + gy(20) + '" stroke="' + INK + '" stroke-width="1.8"/>'
      + '<g font-family="' + FONT + '" font-size="10" fill="' + MUTED + '" direction="ltr">';
    for (i = 0; i <= 10; i += 2) g += '<text x="' + gx(i) + '" y="' + (gy(0) + 14) + '" text-anchor="middle">' + i + '</text>';
    for (i = 5; i <= 20; i += 5) g += '<text x="' + (gx(0) - 6) + '" y="' + (gy(i) + 3.5) + '" text-anchor="end">' + i + '</text>';
    g += '</g><text x="' + gx(10) + '" y="' + (gy(0) + 28) + '" text-anchor="end" font-size="12" fill="' + MUTED + '">ימים</text>'
      + '<text x="' + (gx(0) + 6) + '" y="' + (gy(20) - 4) + '" font-size="12" fill="' + MUTED + '">גובה בס״מ</text>';
    function pointG(id, label) {
      return '<g id="' + id + '" style="cursor:grab" tabindex="0" role="button" aria-label="' + label + '">'
        + '<circle r="24" fill="transparent"/><circle r="8" fill="' + MAIN + '" stroke="#fff" stroke-width="2.5"/></g>';
    }
    ctx.draw(g
      + '<polygon id="tri" points="0,0 0,0 0,0" fill="' + WARM_SOFT + '" fill-opacity=".8"/>'
      + '<line id="seg" x1="0" y1="0" x2="0" y2="0" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>'
      + '<line id="legRun" x1="0" y1="0" x2="0" y2="0" stroke="' + WARM + '" stroke-width="3.5" stroke-linecap="round"/>'
      + '<line id="legRise" x1="0" y1="0" x2="0" y2="0" stroke="' + MAIN + '" stroke-width="3.5" stroke-linecap="round"/>'
      + '<g id="pts">' + pointG('pA', 'נקודה כחולה ראשונה. חצים מזיזים אותה') + pointG('pB', 'נקודה כחולה שנייה. חצים מזיזים אותה') + '</g>');
    var gA = ctx.el('pA'), gB = ctx.el('pB');
    function setCell(k, v) { strip.querySelector('[data-v="' + k + '"]').textContent = v; }
    function render() {
      var l = pts[0].x < pts[1].x ? pts[0] : pts[1];
      var r = l === pts[0] ? pts[1] : pts[0];
      var dx = r.x - l.x, dy = r.y - l.y;
      var f = fmt(dy, dx);
      var sg = ctx.el('seg');
      sg.setAttribute('x1', gx(l.x)); sg.setAttribute('y1', gy(l.y)); sg.setAttribute('x2', gx(r.x)); sg.setAttribute('y2', gy(r.y));
      ctx.el('tri').setAttribute('points', gx(l.x) + ',' + gy(l.y) + ' ' + gx(r.x) + ',' + gy(l.y) + ' ' + gx(r.x) + ',' + gy(r.y));
      var a = ctx.el('legRun'), b = ctx.el('legRise');
      a.setAttribute('x1', gx(l.x)); a.setAttribute('x2', gx(r.x)); a.setAttribute('y1', gy(l.y)); a.setAttribute('y2', gy(l.y));
      b.setAttribute('x1', gx(r.x)); b.setAttribute('x2', gx(r.x)); b.setAttribute('y1', gy(l.y)); b.setAttribute('y2', gy(r.y));
      gA.setAttribute('transform', 'translate(' + gx(pts[0].x) + ' ' + gy(pts[0].y) + ')');
      gB.setAttribute('transform', 'translate(' + gx(pts[1].x) + ' ' + gy(pts[1].y) + ')');
      setCell('dx', String(dx)); setCell('dy', num(dy)); setCell('rate', (f.exact ? '' : '\u2248 ') + f.text);
      ctx.caption(m('(' + num(r.y) + ' ' + MINUS + ' ' + num(l.y) + ') \u00F7 (' + r.x + ' ' + MINUS + ' ' + l.x + ')' + f.eq + f.text));
      if (!done) {
        if (dy === 2 * dx) ctx.note('הקצב הוא ' + m('2') + ' ס״מ ליום. הצמח גדל שני ס״מ בכל יום.', 'good');
        else ctx.note('בינתיים הקצב הוא ' + m(f.text) + ' ס״מ ליום. צריך ' + m('2') + '.');
      }
    }
    function finish() {
      if (done) return;
      var l = pts[0].x < pts[1].x ? pts[0] : pts[1];
      var r = l === pts[0] ? pts[1] : pts[0];
      if (r.x !== l.x && r.y - l.y === 2 * (r.x - l.x)) {
        done = true;
        ctx.sfx('correct');
        ctx.burst(18);
        ctx.say('מצוין. שינוי הגובה חלקי שינוי הזמן הוא ' + m('2') + ' ס״מ ליום.', { mood: 'happy', attn: true });
        ctx.solved();
      }
    }
    function movePoint(idx, dx, dy) {
      var o = pts[1 - idx];
      var nx = clamp(pts[idx].x + dx, 0, 10);
      var ny = clamp(pts[idx].y + dy, 0, 20);
      if (nx === o.x) nx = clamp(nx + (dx || 1), 0, 10);
      if (nx === o.x) return;
      if (nx !== pts[idx].x || ny !== pts[idx].y) {
        pts[idx].x = nx; pts[idx].y = ny;
        ctx.sfx('tick');
        render();
        finish();
      }
    }
    ctx.drag(ctx.el('pts'), {
      start: function (x, y) {
        var d0 = Math.abs(x - gx(pts[0].x)) + Math.abs(y - gy(pts[0].y));
        var d1 = Math.abs(x - gx(pts[1].x)) + Math.abs(y - gy(pts[1].y));
        which = d0 <= d1 ? 0 : 1;
      },
      move: function (x, y) {
        var nx = clamp(Math.round((x - 44) / 32), 0, 10);
        var ny = clamp(Math.round((262 - y) / 11), 0, 20);
        if (nx === pts[1 - which].x) return;
        if (nx !== pts[which].x || ny !== pts[which].y) {
          pts[which].x = nx; pts[which].y = ny;
          ctx.sfx('tick');
          render();
        }
      },
      end: function () { finish(); }
    });
    function keyMove(idx, el) {
      el.addEventListener('keydown', function (e) {
        var dx = 0, dy = 0;
        if (e.key === 'ArrowLeft') dx = -1;
        else if (e.key === 'ArrowRight') dx = 1;
        else if (e.key === 'ArrowUp') dy = 1;
        else if (e.key === 'ArrowDown') dy = -1;
        else return;
        e.preventDefault();
        movePoint(idx, dx, dy);
      });
    }
    keyMove(0, gA);
    keyMove(1, gB);
    var box = ctx.extra(CSS + '<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)">'
      + cell('שינוי בזמן', 'dx', WARM) + cell('שינוי בגובה', 'dy', MAIN) + cell('קצב', 'rate', GOOD) + '</div>'
      + '<div class="sceneStrip rcrow" style="margin-top:8px">'
      + bt('נקודה א', 'data-sel="0" aria-pressed="true"') + bt('נקודה ב', 'data-sel="1" aria-pressed="false"')
      + bt('\u2190', 'data-mv="-1,0"', 'הזז שמאלה') + bt('\u2191', 'data-mv="0,1"', 'הזז למעלה')
      + bt('\u2193', 'data-mv="0,-1"', 'הזז למטה') + bt('\u2192', 'data-mv="1,0"', 'הזז ימינה') + '</div>');
    strip = box.children[1];
    pad = box.children[2];
    ctx.register('pad', pad);
    pad.querySelectorAll('[data-sel]').forEach(function (b) {
      b.addEventListener('click', function () {
        sel = Number(b.getAttribute('data-sel'));
        pad.querySelectorAll('[data-sel]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        ctx.sfx('click');
      });
    });
    pad.querySelectorAll('[data-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = b.getAttribute('data-mv').split(',');
        movePoint(sel, Number(d[0]), Number(d[1]));
      });
    });
    render();
  }

  /* ---------- scenes 2 and 4: pick a segment, enter its rate ---------- */
  function taskScene(ctx, cfg) {
    var sel = 0, guess = [], done = [], finished = false, k, box, valEl;
    for (k = 0; k < cfg.items.length; k++) { guess.push(0); done.push(false); }
    function locked(i) {
      return (cfg.items[i].needs || []).some(function (j) { return !done[j]; });
    }
    function redraw() {
      ctx.draw(cfg.draw(sel, done));
      ctx.svg.querySelectorAll('[data-seg]').forEach(function (n) {
        n.addEventListener('click', function () { choose(Number(n.getAttribute('data-seg'))); });
      });
    }
    function paintUi() {
      var it = cfg.items[sel];
      box.querySelectorAll('[data-item]').forEach(function (b) {
        var i = Number(b.getAttribute('data-item'));
        var item = cfg.items[i];
        if (!item) return;
        b.setAttribute('aria-pressed', i === sel ? 'true' : 'false');
        b.textContent = item.name + (done[i] ? ' \u2713' : '');
      });
      valEl.textContent = num(guess[sel]);
      valEl.setAttribute('aria-valuenow', String(guess[sel]));
      ctx.caption(done[sel] ? m(it.calc) : m('\u0394x = ' + num(it.dx) + '   \u0394y = ' + num(it.dy)));
    }
    function choose(i) {
      sel = clamp(i, 0, cfg.items.length - 1);
      redraw();
      paintUi();
      ctx.sfx('click');
    }
    function change(d) {
      if (done[sel]) return;
      guess[sel] = clamp(guess[sel] + d, -9, 9);
      ctx.sfx('tick');
      paintUi();
    }
    function check() {
      var it = cfg.items[sel];
      if (done[sel]) { ctx.note('הקטע הזה כבר חושב. בחר קטע אחר.'); return; }
      if (locked(sel)) { ctx.sfx('error'); ctx.note(cfg.lockNote); return; }
      var gv = guess[sel];
      if (gv === it.ans) {
        done[sel] = true;
        ctx.sfx('correct');
        ctx.note('נכון. ' + m(it.calc) + ' ' + cfg.unit + '. ' + it.why, 'good');
        var nxt = -1;
        for (var j = 0; j < cfg.items.length; j++) { if (!done[j] && nxt < 0) nxt = j; }
        if (nxt < 0) {
          if (!finished) {
            finished = true;
            ctx.burst(18);
            ctx.say(cfg.finalSay, { mood: 'happy', attn: true });
            ctx.solved();
          }
          redraw(); paintUi();
        } else {
          sel = nxt; redraw(); paintUi();
        }
        return;
      }
      ctx.sfx('error');
      if (it.by && it.by[String(gv)]) ctx.note(it.by[String(gv)]);
      else if (gv === it.dy) ctx.note('זה השינוי בפלט בלבד. חלק אותו בשינוי בקלט, ' + m(num(it.dx)) + '.');
      else if (gv === -it.ans && it.ans !== 0) ctx.note('הגודל נכון אבל הסימן הפוך. האם כאן הערך עולה או יורד?');
      else ctx.note('עוד לא. חשב שינוי בפלט ÷ שינוי בקלט: ' + m('\u0394y \u00F7 \u0394x') + ' בקטע שבחרת.');
    }
    box = ctx.extra(CSS + '<div class="sceneStrip rcrow">'
      + cfg.items.map(function (it, i) { return bt(it.name, 'data-item="' + i + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '"'); }).join('') + '</div>'
      + '<div class="sceneStrip rcrow" style="margin-top:8px">'
      + bt(MINUS, 'data-d="-1"', 'הפחת אחד מהקצב') + '<span class="rcv math" tabindex="0" role="spinbutton" aria-label="הקצב שאתה בוחר" aria-valuemin="-9" aria-valuemax="9" aria-valuenow="0" data-val>0</span>'
      + bt('+', 'data-d="1"', 'הוסף אחד לקצב') + '<span style="font-weight:800">' + cfg.unit + '</span>' + bt('בדוק', 'data-chk') + '</div>');
    valEl = box.querySelector('[data-val]');
    ctx.register('pad', box);
    box.querySelectorAll('[data-item]').forEach(function (b) {
      b.addEventListener('click', function () { choose(Number(b.getAttribute('data-item'))); });
    });
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { change(Number(b.getAttribute('data-d'))); });
    });
    box.querySelector('[data-chk]').addEventListener('click', check);
    box.addEventListener('keydown', function (e) {
      var onItem = e.target && e.target.hasAttribute && e.target.hasAttribute('data-item');
      if (e.key === 'ArrowUp') { e.preventDefault(); change(1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); change(-1); }
      else if (onItem && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        choose(sel + (e.key === 'ArrowRight' ? 1 : -1));
        var nb = box.querySelector('[data-item="' + sel + '"]');
        if (nb) nb.focus();
      } else if (e.key === 'Enter' && e.target === valEl) { e.preventDefault(); check(); }
    });
    redraw();
    paintUi();
    ctx.note(cfg.start);
  }

  function tableScene(ctx) {
    var rows = [[1, 5], [3, 11], [7, 23]];
    taskScene(ctx, {
      unit: 'ליחידת זמן',
      start: 'בחר קטע, חשב את הקצב שלו עם הכפתורים ' + m('+') + ' ו־' + m(MINUS) + ' או עם חיצי המקלדת, ולחץ בדוק.',
      lockNote: 'קודם חשב את הקטעים האחרים.',
      finalSay: 'שני הקטעים נותנים ' + m('3') + '. הקצב קבוע, למרות שהמרווחים שונים.',
      draw: function (sel, done) { return tableSVG(rows, ['זמן', 'ערך'], sel, done); },
      items: [
        { name: 'קטע ראשון', dx: 2, dy: 6, ans: 3, calc: '(11 ' + MINUS + ' 5) \u00F7 (3 ' + MINUS + ' 1) = 6 \u00F7 2 = 3', why: 'חילקנו בגודל המרווח, ' + m('2') + '.' },
        { name: 'קטע שני', dx: 4, dy: 12, ans: 3, calc: '(23 ' + MINUS + ' 11) \u00F7 (7 ' + MINUS + ' 3) = 12 \u00F7 4 = 3', why: 'המרווח כאן ' + m('4') + ', לא ' + m('2') + '. הקצב קבוע.' }
      ]
    });
  }

  /* ---------- scene 3: the diver, a negative rate ---------- */
  function diverScene(ctx) {
    var gv = 0, unit = '', done = false, box, valEl;
    function tx(t) { return 60 + 56 * t; }
    function ty(v) { return 24 + (14 - v) * 6.2; }
    var g = '<style>#hdl:focus-visible{outline:none}#hdl:focus-visible circle+circle{stroke:' + WARM + ';stroke-width:5}</style>', i;
    for (i = 0; i <= 5; i++) {
      g += '<line x1="' + tx(i) + '" y1="' + ty(14) + '" x2="' + tx(i) + '" y2="' + ty(-28) + '" stroke="' + LINE + '" stroke-width="0.8" opacity=".7"/>'
        + '<text x="' + tx(i) + '" y="' + (ty(-28) + 14) + '" text-anchor="middle" font-size="11" fill="' + MUTED + '" font-family="' + FONT + '">' + i + '</text>';
    }
    for (i = -20; i <= 10; i += 10) {
      g += '<line x1="' + tx(0) + '" y1="' + ty(i) + '" x2="' + tx(5) + '" y2="' + ty(i) + '" stroke="' + (i === 0 ? MAIN : LINE) + '" stroke-width="' + (i === 0 ? 2.5 : 0.8) + '" opacity=".8"/>'
        + '<text x="' + (tx(0) - 8) + '" y="' + (ty(i) + 4) + '" text-anchor="end" font-size="11" fill="' + MUTED + '" font-family="' + FONT + '">' + num(i) + '</text>';
    }
    g += '<text x="' + tx(5) + '" y="' + (ty(0) - 6) + '" text-anchor="end" font-size="12" fill="' + MAIN + '">פני המים</text>'
      + '<text x="' + tx(5) + '" y="' + (ty(-28) + 28) + '" text-anchor="end" font-size="12" fill="' + MUTED + '">שניות</text>'
      + '<text x="' + (tx(0) + 4) + '" y="' + (ty(14) + 8) + '" font-size="12" fill="' + MUTED + '">גובה במטרים</text>';
    ctx.draw(g
      + '<line id="gl" x1="' + tx(0) + '" y1="' + ty(-2) + '" x2="' + tx(5) + '" y2="' + ty(-2) + '" stroke="' + WARM + '" stroke-width="3.5" stroke-dasharray="9 6" stroke-linecap="round"/>'
      + '<circle cx="' + tx(0) + '" cy="' + ty(-2) + '" r="7" fill="' + MAIN + '" stroke="#fff" stroke-width="2.5"/>'
      + '<circle cx="' + tx(5) + '" cy="' + ty(-17) + '" r="9" fill="none" stroke="' + RED + '" stroke-width="3"/>'
      + '<g font-family="' + FONT + '" font-size="12" fill="' + INK + '" direction="ltr"><text x="' + (tx(0) + 10) + '" y="' + (ty(-2) + 18) + '">(0, ' + MINUS + '2)</text>'
      + '<text x="' + (tx(5) - 60) + '" y="' + (ty(-17) + 24) + '">(5, ' + MINUS + '17)</text></g>'
      + '<g id="hdl" tabindex="0" role="slider" aria-label="קצב הצוללן. חצים למעלה ולמטה משנים אותו" aria-valuemin="-5" aria-valuemax="3" aria-valuenow="0" style="cursor:grab">'
      + '<circle r="26" fill="transparent"/><circle r="9" fill="' + WARM + '" stroke="#fff" stroke-width="2.5"/></g>');
    var hdl = ctx.el('hdl'), gl = ctx.el('gl');
    function render() {
      var endV = -2 + 5 * gv;
      gl.setAttribute('y2', ty(endV));
      hdl.setAttribute('transform', 'translate(' + tx(5) + ' ' + ty(endV) + ')');
      hdl.setAttribute('aria-valuenow', String(gv));
      valEl.textContent = num(gv);
      valEl.setAttribute('aria-valuenow', String(gv));
      ctx.caption('הקצב שבחרת: ' + m(num(gv)) + ' ' + (unit ? box.querySelector('[data-u="' + unit + '"]').getAttribute('data-name') : 'ביחידות שעוד לא בחרת'));
      if (gv === -3 && unit === 'mps') {
        ctx.el('gl').setAttribute('stroke', GOOD);
        if (!done) {
          done = true;
          ctx.sfx('correct');
          ctx.burst(18);
          ctx.note('בדיוק. ' + m('(' + MINUS + '17 ' + MINUS + ' (' + MINUS + '2)) \u00F7 5 = ' + MINUS + '15 \u00F7 5 = ' + MINUS + '3') + ' מטר לשנייה. המינוס אומר ירידה.', 'good');
          ctx.say('הצוללן יורד, ולכן הקצב שלילי: ' + m(MINUS + '3') + ' מטר לשנייה.', { mood: 'happy', attn: true });
          ctx.solved();
        }
      } else {
        ctx.el('gl').setAttribute('stroke', WARM);
        if (!done) {
          if (gv === -3) ctx.note('הערך נכון. עכשיו בחר את היחידה: כמה מטרים על כל שנייה?');
          else if (gv === 3) ctx.note('הצוללן יורד. מה הסימן של קצב ירידה?');
          else if (unit === 'mps' || unit === '') ctx.note('הזז את הקצה הכתום עד שהקו המקווקו יעבור דרך העיגול האדום, ובחר יחידה.');
          else ctx.note('בדוק את היחידה: הקצב הוא פלט ליחידת קלט, מטרים לכל שנייה.');
        }
      }
    }
    function setG(v) {
      var n = clamp(v, -5, 3);
      if (n === gv) return;
      gv = n;
      ctx.sfx('tick');
      render();
    }
    ctx.drag(hdl, {
      start: function () {},
      move: function (x, y) {
        var v = 14 - (y - 24) / 6.2;
        setG(Math.round((v + 2) / 5));
      },
      end: function () {}
    });
    hdl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setG(gv + 1); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setG(gv - 1); }
    });
    box = ctx.extra(CSS + '<div class="sceneStrip rcrow">'
      + bt(MINUS, 'data-d="-1"', 'הפחת אחד מהקצב') + '<span class="rcv math" tabindex="0" role="spinbutton" aria-label="הקצב שאתה בוחר" aria-valuemin="-5" aria-valuemax="3" aria-valuenow="0" data-val>0</span>'
      + bt('+', 'data-d="1"', 'הוסף אחד לקצב') + '</div>'
      + '<div class="sceneStrip rcrow" style="margin-top:8px">'
      + bt('מטר לשנייה', 'data-u="mps" data-name="מטר לשנייה" aria-pressed="false"')
      + bt('שנייה למטר', 'data-u="spm" data-name="שנייה למטר" aria-pressed="false"')
      + bt('מטר', 'data-u="m" data-name="מטר" aria-pressed="false"') + '</div>');
    valEl = box.querySelector('[data-val]');
    ctx.register('pad', box);
    box.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function () { setG(gv + Number(b.getAttribute('data-d'))); });
    });
    box.querySelectorAll('[data-u]').forEach(function (b) {
      b.addEventListener('click', function () {
        unit = b.getAttribute('data-u');
        box.querySelectorAll('[data-u]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        ctx.sfx('click');
        render();
      });
    });
    valEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') { e.preventDefault(); setG(gv + 1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setG(gv - 1); }
    });
    render();
  }

  function brokenScene(ctx) {
    taskScene(ctx, {
      unit: 'ס״מ לשנייה',
      start: 'לחץ על קטע בגרף או בחר אותו בכפתורים, חשב את הקצב עם ' + m('+') + ' ו־' + m(MINUS) + ' או עם חיצי המקלדת, ולחץ בדוק.',
      lockNote: 'קודם חשב את שלושת הקטעים, ורק אחר כך את כל המסלול.',
      finalSay: 'לכל קטע קצב משלו, וכל המסלול יחד נותן קצב ממוצע ' + m('0') + '.',
      draw: graphSVG,
      items: [
        { name: 'קטע א', dx: 2, dy: 6, ans: 3, calc: '6 \u00F7 2 = 3', why: 'המים עולים.' },
        { name: 'קטע ב', dx: 2, dy: 0, ans: 0, calc: '0 \u00F7 2 = 0', why: 'קטע אופקי: אין שינוי, הקצב אפס.' },
        { name: 'קטע ג', dx: 3, dy: -6, ans: -2, calc: '(0 ' + MINUS + ' 6) \u00F7 (7 ' + MINUS + ' 4) = ' + MINUS + '6 \u00F7 3 = ' + MINUS + '2', why: 'המים יורדים, ולכן הקצב שלילי.' },
        {
          name: 'כל המסלול', dx: 7, dy: 0, ans: 0, needs: [0, 1, 2], calc: '(0 ' + MINUS + ' 0) \u00F7 7 = 0', why: 'התחלנו וסיימנו באותו גובה.',
          by: { '3': 'זה קצב הקטע הראשון בלבד. קצב ממוצע מחשבים מהשינוי הכולל ומהזמן הכולל.', '-2': 'זה קצב הקטע האחרון בלבד. השתמש בשינוי הכולל ובזמן הכולל, ' + m('7') + '.' }
        }
      ]
    });
  }

  /* ---------- the steps ---------- */
  var HEADS1 = ['זמן בשניות', 'אורך בס״מ'];
  var HEADS2 = ['זמן', 'ערך'];
  var steps = [
    {
      mode: 'intro',
      tA: 'קצב השתנות',
      tM: '\u0394y \u00F7 \u0394x',
      sub: 'כמה משתנה הפלט על כל יחידת קלט.',
      tip: 'שלום, אני אליהו. מילאתי מכל: ' + m('12') + ' ליטרים ב־' + m('4') + ' דקות. כמה ליטרים על כל דקה?',
      emoji: '🚰',
      eq: m('12 \u00F7 4 = 3'),
      art: '<svg viewBox="0 0 300 130" width="100%" role="img" aria-label="שני מכלים: בדקה אפס המכל ריק, בדקה ארבע יש בו שנים עשר ליטרים">'
        + '<g font-family="' + FONT + '" font-size="13" fill="' + INK + '" text-anchor="middle" direction="ltr">'
        + '<rect x="40" y="20" width="70" height="80" rx="6" fill="#fff" stroke="' + INK + '" stroke-width="3"/>'
        + '<rect x="190" y="20" width="70" height="80" rx="6" fill="#fff" stroke="' + INK + '" stroke-width="3"/>'
        + '<rect x="193" y="40" width="64" height="57" fill="' + MAIN + '" opacity=".6"/>'
        + '<text x="75" y="118">0 L</text><text x="225" y="118">12 L</text>'
        + '<text x="75" y="14">t = 0</text><text x="225" y="14">t = 4</text>'
        + '<text x="150" y="66" font-size="26">\u2192</text></g></svg>',
      note: 'הקצב הוא השינוי בפלט, ' + m('12') + ' ליטרים, חלקי השינוי בקלט, ' + m('4') + ' דקות: ' + m('3') + ' ליטרים לדקה.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'קצב גדילה של צמח',
      sub: 'הזז את שתי הנקודות בגרירה, בכפתורי החצים שמתחת לגרף או במקלדת (Tab ואז חיצים), עד שהקצב יהיה ' + m('2') + ' ס״מ ליום.',
      tip: 'דוגמה: מ־' + m('(0, 3)') + ' ל־' + m('(8, 19)') + ' קצב הגדילה הוא ' + m('(19 ' + MINUS + ' 3) \u00F7 8 = 2') + '. עכשיו נסה בעצמך.',
      cue: 'הזז את הנקודות עד שהקצב יהיה 2',
      cueDone: 'יפה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף של גובה צמח לפי ימים, עם שתי נקודות שאפשר להזיז ומשולש שמראה את השינוי בזמן ואת השינוי בגובה',
      nudge: { target: 'scene', text: 'הזז נקודה בגרירה או בכפתורי החצים.' },
      setup: growScene
    },
    {
      mode: 'quiz',
      tA: 'קצב מטבלה',
      sub: 'בטבלה: אחרי ' + m('2') + ' שניות האורך ' + m('7') + ' ס״מ, ואחרי ' + m('5') + ' שניות האורך ' + m('16') + ' ס״מ. מה הקצב?',
      tip: 'חשב את ההפרש בין שני האורכים, ואת ההפרש בין שני הזמנים, ואז חלק.',
      btn: 'המשך ←',
      aspect: [W, 250],
      alt: 'טבלה עם שתי שורות: זמן שתיים ואורך שבע, זמן חמש ואורך שש עשרה',
      setup: tablePicture([[2, 7], [5, 16]], HEADS1),
      win: 'נכון. ' + m('(16 ' + MINUS + ' 7) \u00F7 (5 ' + MINUS + ' 2) = 9 \u00F7 3 = 3') + ' ס״מ לשנייה.',
      wrongSay: 'חלק את שינוי האורך בשינוי הזמן.',
      opts: [
        { t: m('3') + ' ס״מ לשנייה', c: true, f: 'שינוי האורך ' + m('9') + ' חלקי שינוי הזמן ' + m('3') + '.' },
        { t: m('9') + ' ס״מ לשנייה', f: 'חישבת רק את הפרש האורך. צריך לחלק בפרש הזמן, ' + m('3') + '.' },
        { t: m('16 \u00F7 5 = 3.2') + ' ס״מ לשנייה', f: 'חילקת נקודה אחת. חשוב להשתמש בשינוי בין שתי שורות.' },
        { t: m('1 \u00F7 3') + ' ס״מ לשנייה', f: 'הפכת את היחס. הקצב הוא פלט חלקי קלט, ולא ההפך.' }
      ],
      hints: [
        'עבור על שתי השורות: מה השתנה באורך, ומה השתנה בזמן?',
        'שינוי האורך הוא ' + m('16 ' + MINUS + ' 7') + '. שינוי הזמן הוא ' + m('5 ' + MINUS + ' 2') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'טבלה עם מרווחים לא שווים',
      sub: 'בחר קטע בכפתורים או בחיצים ימינה ושמאלה, והזן את הקצב עם ' + m('+') + ' ו־' + m(MINUS) + ' או בחיצים למעלה ולמטה. אחר כך Enter או הכפתור בדוק.',
      tip: 'ההפרשים בטבלה שונים, אבל גם המרווחים שונים. חלק כל הפרש במרווח שלו.',
      cue: 'חשב את הקצב בשני הקטעים',
      cueDone: 'שני הקטעים חושבו. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, 250],
      alt: 'טבלה עם שלוש שורות: זמן אחד ערך חמש, זמן שלוש ערך אחת עשרה, זמן שבע ערך עשרים ושלוש',
      nudge: { target: 'pad', text: 'בחר קטע והזן את הקצב שלו.' },
      setup: tableScene
    },
    {
      mode: 'quiz',
      tA: 'האם הקצב קבוע?',
      sub: 'בטבלה: ' + m('t = 1, 3, 7') + ' ו־' + m('y = 5, 11, 23') + '. האם הקצב קבוע?',
      tip: 'חשב קצב לכל קטע בנפרד, ואז השווה.',
      btn: 'המשך ←',
      aspect: [W, 250],
      alt: 'טבלה עם שלוש שורות: זמן אחד ערך חמש, זמן שלוש ערך אחת עשרה, זמן שבע ערך עשרים ושלוש',
      setup: tablePicture([[1, 5], [3, 11], [7, 23]], HEADS2),
      win: 'נכון. בשני הקטעים הקצב ' + m('3') + ', ולכן הוא קבוע.',
      wrongSay: 'חשב כל קטע בנפרד: שינוי חלקי מרווח.',
      opts: [
        { t: 'כן, ' + m('3') + ' ליחידת זמן', c: true, f: m('6 \u00F7 2 = 3') + ' וגם ' + m('12 \u00F7 4 = 3') + '. הקצב קבוע.' },
        { t: 'לא, כי ' + m('6') + ' ו־' + m('12') + ' שונים', f: 'ההפרשים שונים כי גם המרווחים שונים. חלק כל הפרש במרווח שלו.' },
        { t: 'כן, ' + m('6'), f: m('6') + ' הוא הפרש בלבד. מחלקים ב־' + m('2') + '.' },
        { t: 'אי אפשר לדעת', f: 'אפשר. כל קטע מחושב בנפרד, ואז משווים.' }
      ],
      hints: [
        'יש כאן שני קטעים. חשב קצב לכל אחד.',
        'הקטע הראשון: ' + m('(11 ' + MINUS + ' 5) \u00F7 (3 ' + MINUS + ' 1)') + '. הקטע השני: ' + m('(23 ' + MINUS + ' 11) \u00F7 (7 ' + MINUS + ' 3)') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'הצוללן יורד',
      sub: 'צוללן היה בגובה ' + m(MINUS + '2') + ' מטר, ואחרי ' + m('5') + ' שניות בגובה ' + m(MINUS + '17') + ' מטר. גרור את הקצה הכתום, או לחץ ' + m('+') + ' ו־' + m(MINUS) + ' או חצים במקלדת, ובחר יחידה.',
      tip: 'כאשר הערך יורד, הקצב שלילי. חשב שינוי בגובה חלקי שינוי בזמן.',
      cue: 'מצא את הקצב ואת היחידה',
      cueDone: 'הקצב והיחידה נכונים. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף של גובה צוללן לפי שניות: נקודת התחלה מתחת לפני המים, עיגול אדום בשנייה חמש וקו מקווקו שאפשר להזיז',
      nudge: { target: 'scene', text: 'גרור את הקצה הכתום או לחץ על הכפתורים.' },
      setup: diverScene
    },
    {
      mode: 'quiz',
      tA: 'מה הקצב של הצוללן?',
      sub: 'הגובה ירד מ־' + m(MINUS + '2') + ' ל־' + m(MINUS + '17') + ' מטר ב־' + m('5') + ' שניות.',
      tip: 'שים לב לסימן וליחידה. חשב שינוי חלקי זמן.',
      btn: 'המשך ←',
      win: 'נכון. ' + m('(' + MINUS + '17 ' + MINUS + ' (' + MINUS + '2)) \u00F7 5 = ' + MINUS + '3') + ' מטר לשנייה.',
      wrongSay: 'הצוללן יורד. מה הסימן של השינוי בגובה?',
      opts: [
        { t: m(MINUS + '3') + ' מ׳ לשנייה', c: true, f: 'ירידה של ' + m('15') + ' מטר ב־' + m('5') + ' שניות: קצב שלילי.' },
        { t: m('3') + ' מ׳ לשנייה', f: 'הצוללן יורד, ולכן הקצב שלילי.' },
        { t: m(MINUS + '15') + ' מ׳ לשנייה', f: 'זה השינוי הכולל. חלק ב־' + m('5') + ' שניות.' },
        { t: m(MINUS + '3.4') + ' מ׳ לשנייה', f: 'חילקת את הגובה הסופי ולא את השינוי.' }
      ],
      hints: [
        'מצא את השינוי בגובה: הגובה הסופי פחות הגובה ההתחלתי.',
        m('' + MINUS + '17 ' + MINUS + ' (' + MINUS + '2)') + ' הוא ' + m(MINUS + '15') + '. עכשיו חלק בזמן.'
      ]
    },
    {
      mode: 'scene',
      tA: 'גרף שבור: מילוי מכל',
      sub: 'גובה המים במכל: ' + m('(0, 0)') + ', ' + m('(2, 6)') + ', ' + m('(4, 6)') + ', ' + m('(7, 0)') + '. בחר קטע בלחיצה על הגרף, בכפתורים או בחיצים, והזן את הקצב שלו. בסוף חשב את הקצב הממוצע.',
      tip: 'לכל קטע קצב משלו. קטע אופקי הוא קצב אפס, וירידה היא קצב שלילי.',
      cue: 'חשב שלושה קצבים ואחר כך קצב ממוצע',
      cueDone: 'כל החישובים נכונים. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גרף שבור של גובה מים לפי שניות: עולה שש יחידות בשתי שניות, אופקי שתי שניות, ויורד חזרה לאפס בשלוש שניות',
      nudge: { target: 'pad', text: 'בחר קטע והזן את הקצב שלו.' },
      setup: brokenScene
    },
    {
      mode: 'quiz',
      tA: 'מה הקצב הממוצע?',
      sub: 'מה הקצב הממוצע של גובה המים על כל ' + m('7') + ' השניות?',
      tip: 'קצב ממוצע הוא השינוי הכולל חלקי הזמן הכולל. הוא אינו ממוצע של הקצבים.',
      btn: 'לסיכום ←',
      aspect: [W, H],
      alt: 'גרף שבור שמתחיל באפס, עולה לשש, נשאר שש ויורד חזרה לאפס בשנייה שבע',
      setup: function (ctx) { ctx.draw(graphSVG(-1, null)); },
      win: 'נכון. המים התחילו וגמרו באותו גובה, לכן ' + m('0 \u00F7 7 = 0') + '.',
      wrongSay: 'חשב את השינוי הכולל ואת הזמן הכולל.',
      opts: [
        { t: m('0') + ' ס״מ לשנייה', c: true, f: 'השינוי הכולל ' + m('0') + ' חלקי ' + m('7') + ' שניות.' },
        { t: m('3') + ' ס״מ לשנייה', f: 'זה קצב הקטע הראשון בלבד.' },
        { t: m('1 \u00F7 3') + ' ס״מ לשנייה', f: 'הקטעים באורכים שונים, לכן אי אפשר לממצע את הקצבים ' + m('3') + ', ' + m('0') + ' ו־' + m(MINUS + '2') + '.' },
        { t: m('6 \u00F7 7') + ' ס״מ לשנייה', f: m('6') + ' הוא הגובה המרבי, לא השינוי הכולל.' }
      ],
      hints: [
        'מה היה הגובה בהתחלה ומה הגובה בסוף?',
        'שינוי כולל חלקי זמן כולל: ' + m('(0 ' + MINUS + ' 0) \u00F7 7') + '.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת את קצב ההשתנות',
      sub: 'קצב הוא שינוי בפלט חלקי שינוי בקלט, עם יחידות וסימן.',
      tip: 'חשבת קצב מגרף, מטבלה, קצב שלילי וקצב ממוצע. הקצב הממוצע הוא השינוי הכולל חלקי הזמן הכולל. גרף מעוקל וסרטוט לפי תיאור נשארים לדפי העבודה.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'החוק שגילית:',
      formula: m('\u0394y \u00F7 \u0394x')
    }
  ];

  window.NoamGame.boot({
    slug: 'rate-of-change-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'קצב מטבלה', math: '9 \u00F7 3' },
      { step: 4, name: 'מרווחים לא שווים', math: '6 \u00F7 2 = 12 \u00F7 4' },
      { step: 6, name: 'קצב שלילי', math: MINUS + '15 \u00F7 5' },
      { step: 8, name: 'קצב ממוצע', math: '0 \u00F7 7' }
    ],
    bonus: {
      label: 'השוואה וחיזוי 🌱',
      closeLabel: 'סגור את התרגול',
      hint: 'חזה מתי הצמח יגיע ל־31 ומתי שני תהליכים יהיו שווים.',
      setup: function (box, ctx) {
        var qs = [
          { text: 'צמח: ' + mt('3') + ' ס״מ ביום ' + mt('0') + ' ו־' + mt('19') + ' ס״מ ביום ' + mt('8') + ', קצב ' + mt('2') + '. באיזה יום יגיע ל־' + mt('31') + ' ס״מ?', ans: 14 },
          { text: 'שני תהליכים: ' + mt('A = 5 + 2t') + ' ו־' + mt('B = 20 ' + MINUS + ' 3t') + '. באיזה ' + mt('t') + ' הם שווים?', ans: 3 },
          { text: 'מה הערך המשותף ברגע הזה?', ans: 11 }
        ];
        var vals = [0, 0, 0], k;
        var html = CSS + '<div class="bTitle">השוואה וחיזוי</div><div class="bSub">הזן שלוש תשובות עם ' + mt('+') + ' ו־' + mt(MINUS) + ' או עם חיצי המקלדת, ולחץ בדוק.</div>';
        for (k = 0; k < qs.length; k++) {
          html += '<div class="rcrow" data-q="' + k + '" style="flex-direction:column"><div>' + qs[k].text + '</div><div class="rcrow">'
            + bt(MINUS, 'data-d="-1"', 'הפחת אחד') + '<span class="rcv math" tabindex="0" role="spinbutton" aria-label="תשובה" aria-valuenow="0" data-val>0</span>'
            + bt('+', 'data-d="1"', 'הוסף אחד') + '<span data-res aria-live="polite"></span></div></div>';
        }
        html += '<div class="bOk" data-ok hidden></div>' + bt('בדוק', 'data-check');
        box.innerHTML = html;
        function setVal(i, v) {
          vals[i] = clamp(v, 0, 40);
          var q = box.querySelector('[data-q="' + i + '"] [data-val]');
          q.textContent = String(vals[i]);
          q.setAttribute('aria-valuenow', String(vals[i]));
        }
        box.querySelectorAll('[data-q]').forEach(function (row) {
          var i = Number(row.getAttribute('data-q'));
          row.querySelectorAll('[data-d]').forEach(function (b) {
            b.addEventListener('click', function () { setVal(i, vals[i] + Number(b.getAttribute('data-d'))); ctx.sfx('tick'); });
          });
          row.querySelector('[data-val]').addEventListener('keydown', function (e) {
            if (e.key === 'ArrowUp') { e.preventDefault(); setVal(i, vals[i] + 1); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); setVal(i, vals[i] - 1); }
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var good = 0, i;
          for (i = 0; i < qs.length; i++) {
            var ok = vals[i] === qs[i].ans;
            if (ok) good += 1;
            box.querySelector('[data-q="' + i + '"] [data-res]').textContent = ok ? '\u2713' : '\u2717';
          }
          var out = box.querySelector('[data-ok]');
          out.hidden = false;
          if (good === qs.length) {
            ctx.sfx('correct');
            out.textContent = 'שלוש נכונות. ' + (31 - 19) + ' ס״מ חלקי 2 הם 6 ימים נוספים, יום 14.';
          } else {
            ctx.sfx('error');
            out.textContent = 'נכונות: ' + good + ' מתוך 3. בדוק שוב את ההפרש לפני שמחלקים.';
          }
        });
      }
    }
  });
}());
