/**
 * נפח הגליל עם אליהו — a game on the engine.
 *
 * The idea: the base of a cylinder is a circle of area pi r squared, and a
 * straight cylinder is that circle repeated layer after layer, so V = pi r^2 h.
 * Read the measures (radius, diameter, height), build layers, see what happens
 * when the radius or the height doubles, then solve backwards for the height.
 * Every choice works with on-screen buttons and the keyboard; the drag handle
 * is a bonus route, never the only one.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var P = window.NoamGame.palette;
  var W = 402, H = 300;
  var INK = P.ink, MAIN = P.main, DARK = P.dark, SOFT = P.soft, LINE = P.line;
  var RED = '#b91c1c', GREEN = '#1d7a46', ORANGE = '#b45309', GREY = '#475569';
  var BTN = 'min-width:44px;min-height:44px;padding:8px 14px;border-radius:12px;border:2px solid ' + MAIN
    + ';background:#fff;color:' + MAIN + ';font-family:Heebo,sans-serif;font-weight:700;font-size:15px;cursor:pointer';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  /** Isolate numbers inside HTML strings that are mostly Hebrew. */
  function ltr(t) { return '<bdi dir="ltr">' + t + '</bdi>'; }
  function svgT(x, y, t, anchor, size, fill) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" direction="ltr" font-size="' + (size || 15)
      + '" font-family="Secular One, sans-serif" fill="' + (fill || INK) + '">' + t + '</text>';
  }
  function hebT(x, y, t, fill) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" direction="rtl" font-size="17" font-weight="700"'
      + ' font-family="Heebo, sans-serif" fill="' + fill + '" stroke="#fff" stroke-width="4" paint-order="stroke">' + t + '</text>';
  }
  /** One straight band of a cylinder: body, then its top ellipse. yb is the bottom centre. */
  function cylBody(cx, yb, rx, ry, ht, f1, f2) {
    var x0 = cx - rx, x1 = cx + rx, yt = yb - ht;
    return '<path d="M' + x0 + ' ' + yt + ' V' + yb + ' A' + rx + ' ' + ry + ' 0 0 0 ' + x1 + ' ' + yb + ' V' + yt + ' Z"'
      + ' fill="' + f1 + '" stroke="' + MAIN + '" stroke-width="2.5" stroke-linejoin="round"/>'
      + '<ellipse cx="' + cx + '" cy="' + yt + '" rx="' + rx + '" ry="' + ry + '" fill="' + f2 + '" stroke="' + MAIN + '" stroke-width="2.5"/>';
  }
  function ryOf(rx) { return Math.max(9, rx * 0.3); }
  /** A cylinder of h layers; the first n layers are drawn solid, the rest as a dashed outline. */
  function layersSvg(r, h, n, u, t, cx, yb) {
    var rx = r * u, ry = ryOf(rx), k, out = '';
    out += '<path d="M' + (cx - rx) + ' ' + (yb - h * t) + ' V' + yb + ' A' + rx + ' ' + ry + ' 0 0 0 ' + (cx + rx) + ' ' + yb
      + ' V' + (yb - h * t) + '" fill="none" stroke="' + LINE + '" stroke-width="2" stroke-dasharray="5 4"/>'
      + '<ellipse cx="' + cx + '" cy="' + (yb - h * t) + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="' + LINE
      + '" stroke-width="2" stroke-dasharray="5 4"/>';
    for (k = 0; k < n; k++) out += cylBody(cx, yb - k * t, rx, ry, t, k % 2 ? '#d3e2ff' : SOFT, '#f4f8ff');
    out += svgT(cx + rx / 2, yb - h * t + 4, 'r = ' + r, 'middle', 14, DARK)
      + '<line x1="' + cx + '" y1="' + (yb - h * t) + '" x2="' + (cx + rx) + '" y2="' + (yb - h * t) + '" stroke="' + RED + '" stroke-width="3"/>';
    return out + svgT(cx - rx - 10, yb - h * t / 2 + 5, 'h = ' + h, 'end', 15, ORANGE);
  }
  /** Static picture for a question or a scene: items of {r, h, dh, rl, dl, hl, vl}. */
  function stillPic(items) {
    var n = items.length, u = n === 1 ? 18 : 14, t = 22, yb = 250, out = '';
    items.forEach(function (it, i) {
      var cx = W * (i + 0.5) / n, rx = it.r * u, ry = ryOf(rx), ht = (it.dh || it.h) * t, yt = yb - ht;
      out += cylBody(cx, yb, rx, ry, ht, SOFT, '#f4f8ff');
      if (it.rl) {
        out += '<line x1="' + cx + '" y1="' + yt + '" x2="' + (cx + rx) + '" y2="' + yt + '" stroke="' + RED + '" stroke-width="3.5"/>'
          + svgT(cx + rx + 8, yt + 5, it.rl, 'start', 16, RED);
      }
      if (it.dl) {
        out += '<line x1="' + (cx - rx) + '" y1="' + yt + '" x2="' + (cx + rx) + '" y2="' + yt + '" stroke="' + GREEN + '" stroke-width="3.5"/>'
          + svgT(cx, yt - ry - 7, it.dl, 'middle', 16, GREEN);
      }
      out += '<line x1="' + (cx - rx - 8) + '" y1="' + yt + '" x2="' + (cx - rx - 8) + '" y2="' + yb + '" stroke="' + ORANGE + '" stroke-width="3"/>'
        + svgT(cx - rx - 14, (yt + yb) / 2 + 5, it.hl, 'end', 16, ORANGE);
      if (it.vl) out += svgT(cx, yb + ry + 24, it.vl, 'middle', 17, MAIN);
    });
    return out;
  }
  function still(items) { return function (ctx) { ctx.draw(stillPic(items)); }; }
  /** Move focus between the enabled buttons of a group with the arrow keys. */
  function arrowNav(group) {
    group.addEventListener('keydown', function (ev) {
      var dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (!dir) return;
      var list = [].slice.call(group.querySelectorAll('button')).filter(function (x) { return !x.disabled; });
      var at = list.indexOf(document.activeElement);
      if (!list.length) return;
      ev.preventDefault();
      list[(at + dir + list.length) % list.length].focus();
    });
  }
  /**
   * One multiple-choice prompt inside a scene. A wrong choice explains itself and
   * is switched off; the right one explains itself and calls onOk.
   */
  function ask(ctx, host, qHtml, opts, label, onOk) {
    var html = '<div style="font-weight:800;font-size:15px;line-height:1.6;text-align:center;margin-bottom:8px">' + qHtml + '</div>'
      + '<div role="group" aria-label="' + label + '" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">';
    opts.forEach(function (o, i) { html += '<button type="button" data-i="' + i + '" style="' + BTN + '">' + o.t + '</button>'; });
    host.innerHTML = html + '</div>';
    host.hidden = false;
    var group = host.querySelector('[role="group"]');
    var list = [].slice.call(group.querySelectorAll('button'));
    arrowNav(group);
    list.forEach(function (btn, i) {
      btn.addEventListener('click', function (ev) {
        var o = opts[i], keyboard = ev.detail === 0, left;
        if (o.c) {
          list.forEach(function (x) { x.disabled = true; });
          btn.style.background = '#e9f9ef';
          btn.style.borderColor = GREEN;
          ctx.sfx('correct');
          ctx.burst(10);
          ctx.note(o.f, 'good');
          onOk(keyboard);
        } else {
          btn.disabled = true;
          btn.style.opacity = '.55';
          ctx.sfx('error');
          ctx.note(o.f);
          left = list.filter(function (x) { return !x.disabled; });
          if (keyboard && left.length) left[0].focus();
        }
      });
    });
    return list;
  }
  var STEPPER = '<div class="stepper" dir="ltr">'
    + '<div class="unit" dir="ltr" data-k="r"><button type="button" data-d="-1" aria-label="הקטן את הרדיוס">\u2212</button>'
    + '<span dir="rtl" style="font:700 14px Heebo,sans-serif">רדיוס</span><bdi class="var math" dir="ltr" data-v="r" aria-live="polite"></bdi>'
    + '<button type="button" data-d="1" aria-label="הגדל את הרדיוס">+</button></div>'
    + '<div class="unit" dir="ltr" data-k="h"><button type="button" data-d="-1" aria-label="הקטן את הגובה">\u2212</button>'
    + '<span dir="rtl" style="font:700 14px Heebo,sans-serif">גובה</span><bdi class="var math" dir="ltr" data-v="h" aria-live="polite"></bdi>'
    + '<button type="button" data-d="1" aria-label="הגדל את הגובה">+</button></div></div>';
  /* ---------- step 1: read the measures ---------- */
  function readScene(ctx) {
    var cx = 160, yb = 225, rx = 70, ry = ryOf(rx), ht = 140, yt = yb - ht, rd = 0, phase = 0, hx = cx + rx + 34;
    var rounds = [
      {
        given: 'נתון: רדיוס ' + ltr('3') + ' ס״מ וגובה ' + ltr('4') + ' ס״מ.',
        lineQ: 'איזה קו הוא <b>הגובה</b> של הגליל?',
        line: [
          { t: 'קו א׳', f: 'קו א׳ הוא רדיוס: הוא יוצא ממרכז העיגול אל השפה. הגובה נמדד מבסיס לבסיס.' },
          { t: 'קו ב׳', f: 'קו ב׳ הוא קוטר, והוא נמצא בתוך העיגול. הגובה הוא הקו שמחבר בין שני הבסיסים.' },
          { t: 'קו ג׳', c: true, f: 'נכון. קו ג׳ מאונך לשני הבסיסים, ולכן הוא הגובה ' + m('4') + '.' },
          { t: 'קו ד׳', f: 'קו ד׳ אלכסוני וארוך מהגובה. הגובה חייב להיות מאונך לשני הבסיסים.' }
        ],
        coefQ: 'מה מקדם π בשטח הבסיס ' + ltr('π · r²') + ' כש־' + ltr('r = 3') + '?',
        coef: [
          { t: '9', c: true, f: 'נכון. ' + m('r² = 3 × 3 = 9') + ', ולכן שטח הבסיס הוא ' + m('9π') + ' סמ״ר.' },
          { t: '6', f: 'זה ' + m('2 × 3') + '. הריבוע פירושו להכפיל את הרדיוס בעצמו: ' + m('3 × 3') + '.' },
          { t: '12', f: 'זה ' + m('3 × 4') + ', רדיוס כפול גובה. הגובה נכנס רק אחרי שמחשבים את שטח הבסיס.' }
        ]
      },
      {
        given: 'נתון: קוטר ' + ltr('8') + ' ס״מ וגובה ' + ltr('3') + ' ס״מ.',
        lineQ: 'איזה קו הוא <b>הקוטר</b>?',
        line: [
          { t: 'קו א׳', f: 'קו א׳ הוא רדיוס, חצי מהקוטר. הקוטר עובר דרך כל העיגול.' },
          { t: 'קו ב׳', c: true, f: 'נכון. קו ב׳ עובר דרך המרכז משפה לשפה, וזה הקוטר ' + m('8') + '.' },
          { t: 'קו ג׳', f: 'קו ג׳ הוא הגובה. הקוטר נמדד על העיגול עצמו.' },
          { t: 'קו ד׳', f: 'קו ד׳ הוא אלכסון של הגליל, לא קוטר.' }
        ],
        coefQ: 'הנוסחה דורשת רדיוס. מה מקדם π בשטח הבסיס?',
        coef: [
          { t: '16', c: true, f: 'נכון. ' + m('r = 8 ÷ 2 = 4') + ' ו־' + m('4² = 16') + '. הנפח: ' + m('16π × 3 = 48π') + ' סמ״ק.' },
          { t: '64', f: 'הצבת ' + m('8') + ', הקוטר, כרדיוס: ' + m('8² = 64') + '. קודם מחלקים ב־' + m('2') + '.' },
          { t: '4', f: 'זה הרדיוס ' + m('4') + ', אבל עוד לא העלית אותו בריבוע. שטח הבסיס הוא ' + m('4 × 4') + '.' }
        ]
      }
    ];
    var lines = '<line x1="' + cx + '" y1="' + yt + '" x2="' + (cx + rx) + '" y2="' + yt + '" stroke="' + RED + '" stroke-width="5"/>'
      + hebT(cx + rx / 2, yt - 6, 'א׳', RED)
      + '<line x1="' + (cx - rx) + '" y1="' + yb + '" x2="' + (cx + rx) + '" y2="' + yb + '" stroke="' + GREEN + '" stroke-width="5"/>'
      + hebT(cx, yb + 26, 'ב׳', GREEN)
      + '<line x1="' + hx + '" y1="' + yt + '" x2="' + hx + '" y2="' + yb + '" stroke="' + ORANGE + '" stroke-width="5"/>'
      + '<line x1="' + (hx - 8) + '" y1="' + yt + '" x2="' + (hx + 8) + '" y2="' + yt + '" stroke="' + ORANGE + '" stroke-width="3"/>'
      + '<line x1="' + (hx - 8) + '" y1="' + yb + '" x2="' + (hx + 8) + '" y2="' + yb + '" stroke="' + ORANGE + '" stroke-width="3"/>'
      + hebT(hx + 24, (yt + yb) / 2 + 6, 'ג׳', ORANGE)
      + '<line x1="' + (cx - rx) + '" y1="' + yt + '" x2="' + (cx + rx) + '" y2="' + yb + '" stroke="' + GREY + '" stroke-width="4" stroke-dasharray="9 5"/>'
      + hebT(cx - 22, (yt + yb) / 2 - 12, 'ד׳', GREY);
    ctx.draw(cylBody(cx, yb, rx, ry, ht, SOFT, '#f4f8ff') + lines);
    ctx.caption(m('V = π · r² · h'));
    var box = ctx.extra('<div data-given style="text-align:center;font-weight:800;font-size:15px;margin-bottom:6px"></div><div data-ask></div>');
    var given = box.querySelector('[data-given]'), host = box.querySelector('[data-ask]');
    function go() {
      var R = rounds[rd];
      given.innerHTML = R.given;
      if (phase === 0) {
        ask(ctx, host, R.lineQ, R.line, 'בחירת קו', function (kb) {
          phase = 1;
          go();
          if (kb) host.querySelector('button').focus();
        });
      } else {
        ask(ctx, host, R.coefQ, R.coef, 'בחירת מקדם', function (kb) {
          rd += 1;
          phase = 0;
          if (rd < rounds.length) {
            go();
            if (kb) host.querySelector('button').focus();
            return;
          }
          host.hidden = true;
          given.innerHTML = 'שני התרגילים הושלמו.';
          ctx.caption(m('16π × 3 = 48π'));
          ctx.say('קודם רדיוס, אחר כך שטח בסיס, ורק בסוף גובה.', { mood: 'happy', attn: true });
          ctx.solved();
        });
      }
    }
    ctx.register('ask', host);
    go();
  }
  /* ---------- step 3: layers ---------- */
  function layersScene(ctx) {
    var r = 2, h = 3, shown = 3, okA = false, okB = false, asked = false, lat = false;
    var u = 15, t = 18, cx = W / 2, yb = 262;
    ctx.draw('<g id="cvBody"></g>'
      + '<g id="cvHandle" tabindex="0" role="slider" aria-label="גובה הגליל. חיצים משנים, Home ו־End קופצים לקצה" aria-valuemin="1" aria-valuemax="10"'
      + ' aria-valuenow="3" aria-orientation="vertical" style="cursor:ns-resize;touch-action:none">'
      + '<rect x="-26" y="-26" width="52" height="52" rx="12" fill="#fff" stroke="' + DARK + '" stroke-width="3"/>'
      + '<path d="M0 -14 V14 M0 -14 L-6 -8 M0 -14 L6 -8 M0 14 L-6 8 M0 14 L6 8" stroke="' + DARK + '" stroke-width="2.5" fill="none"/></g>');
    var box = ctx.extra(STEPPER
      + '<div class="sceneStrip" style="grid-template-columns:repeat(2,1fr);margin-top:8px">'
      + '<div><b>גליל ראשון</b><span data-c="0" style="color:' + GREEN + '">' + m('r = 3, h = 4') + ' ?</span></div>'
      + '<div><b>גליל שני</b><span data-c="1" style="color:' + GREEN + '">' + m('r = 2, h = 9') + ' ?</span></div></div>'
      + '<div data-ask hidden style="margin-top:8px"></div>');
    var host = box.querySelector('[data-ask]');
    var handle = ctx.el('cvHandle');
    function render() {
      var rr = r * r, cells = box.querySelectorAll('[data-c]');
      ctx.el('cvBody').innerHTML = layersSvg(r, h, shown, u, t, cx, yb);
      handle.setAttribute('transform', 'translate(' + Math.min(W - 30, cx + r * u + 40) + ' ' + (yb - h * t) + ')');
      handle.setAttribute('aria-valuenow', String(h));
      handle.setAttribute('aria-valuetext', 'גובה ' + h + ' שכבות');
      box.querySelector('[data-v="r"]').textContent = String(r);
      box.querySelector('[data-v="h"]').textContent = String(h);
      box.querySelectorAll('.unit').forEach(function (unit) {
        var k = unit.getAttribute('data-k'), v = k === 'r' ? r : h, mx = k === 'r' ? 5 : 10;
        unit.querySelectorAll('button').forEach(function (bt) {
          var d = Number(bt.getAttribute('data-d'));
          bt.disabled = (d < 0 && v <= 1) || (d > 0 && v >= mx);
        });
      });
      cells[0].textContent = m('r = 3, h = 4') + (okA ? ' ✓' : ' ?');
      cells[1].textContent = m('r = 2, h = 9') + (okB ? ' ✓' : ' ?');
      ctx.caption(m('V = π × ' + r + '² × ' + h + ' = ' + (rr * h) + 'π'));
      ctx.note('שטח הבסיס ' + m(rr + 'π') + ' סמ״ר. שכבות שמוצגות: ' + m(String(shown)) + ' מתוך ' + m(String(h))
        + '. נפח השכבות האלה: ' + m(rr + 'π × ' + shown + ' = ' + (rr * shown) + 'π') + ' סמ״ק.');
      if (r === 3 && h === 4 && !okA) { okA = true; cells[0].textContent = m('r = 3, h = 4') + ' ✓'; ctx.sfx('correct'); }
      if (r === 2 && h === 9 && !okB) { okB = true; cells[1].textContent = m('r = 2, h = 9') + ' ✓'; ctx.sfx('correct'); }
      if (okA && okB && !asked) {
        asked = true;
        ask(ctx, host, 'שני הגלילים בנפח ' + ltr('36π') + '. עכשיו חשב ' + ltr('2π · 3 · 4 = 24π') + '. מה זה?', [
          { t: 'נפח הגליל', f: 'נפח הוא שטח בסיס כפול גובה: ' + m('9π × 4 = 36π') + ', לא ' + m('24π') + '.' },
          { t: 'שטח המעטפת, לא נפח', c: true, f: 'נכון. ' + m('24π') + ' הוא שטח המעטפת בסמ״ר. הנפח ' + m('36π') + ' נמדד בסמ״ק.' },
          { t: 'שטח הבסיס', f: 'שטח הבסיס הוא ' + m('π × 3² = 9π') + ', לא ' + m('24π') + '.' }
        ], 'מה זה 24π', function () {
          lat = true;
          ctx.say('נפח סופר שכבות של בסיס. מעטפת היא שטח בסמ״ר.', { mood: 'happy', attn: true });
          ctx.solved();
        });
      }
    }
    function setR(v) { v = clamp(v, 1, 5); if (v === r) return; r = v; shown = h; ctx.sfx('click'); render(); }
    function setH(v) { v = clamp(v, 1, 10); if (v === h) return; h = v; shown = h; ctx.sfx('click'); render(); }
    box.querySelectorAll('.unit').forEach(function (unit) {
      var k = unit.getAttribute('data-k');
      unit.querySelectorAll('button').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var d = Number(bt.getAttribute('data-d'));
          if (k === 'r') setR(r + d); else setH(h + d);
        });
      });
      unit.addEventListener('keydown', function (ev) {
        var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[ev.key];
        var mx = k === 'r' ? 5 : 10;
        if (!d && ev.key !== 'Home' && ev.key !== 'End') return;
        ev.preventDefault();
        if (ev.key === 'Home') d = 1 - (k === 'r' ? r : h);
        if (ev.key === 'End') d = mx - (k === 'r' ? r : h);
        if (k === 'r') setR(r + d); else setH(h + d);
      });
    });
    handle.addEventListener('keydown', function (ev) {
      var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[ev.key];
      if (d) { ev.preventDefault(); setH(h + d); }
      else if (ev.key === 'Home') { ev.preventDefault(); setH(1); }
      else if (ev.key === 'End') { ev.preventDefault(); setH(10); }
    });
    ctx.drag(handle, {
      start: function () { handle.focus(); },
      move: function (x, y) { setH(Math.round((yb - y) / t)); },
      end: function () {}
    });
    var more = ctx.button('הצג שכבה נוספת', function () {
      shown = shown < h ? shown + 1 : 0;
      more.textContent = shown < h ? 'הצג שכבה נוספת' : 'הסתר והתחל שוב';
      ctx.sfx('tick');
      render();
      more.textContent = shown < h ? 'הצג שכבה נוספת' : 'הסתר והתחל שוב';
    }, { ghost: true, target: 'layers' });
    ctx.register('stepper', box.querySelector('.stepper'));
    render();
    ctx.register('layers', more);
  }
  /* ---------- step 5: doubling ---------- */
  function doubleScene(ctx) {
    var stage = 0, yb = 235, t = 22, u = 14, items = [{ r: 2, h: 3, v: '12π' }, { r: 4, h: 3, v: '48π' }, { r: 2, h: 6, v: '24π' }], out = '';
    items.forEach(function (it, i) {
      var cx = [75, 200, 325][i], rx = it.r * u, ry = ryOf(rx);
      out += '<g id="dg' + i + '"' + (i ? ' opacity="0"' : '') + '>' + cylBody(cx, yb, rx, ry, it.h * t, SOFT, '#f4f8ff')
        + svgT(cx, yb + ry + 22, ['r = 2, h = 3', 'r = 4, h = 3', 'r = 2, h = 6'][i], 'middle', 14, DARK)
        + '<g id="dv' + i + '" opacity="' + (i ? 0 : 1) + '">' + svgT(cx, yb - it.h * t - ry - 10, 'V = ' + it.v, 'middle', 17, MAIN) + '</g></g>';
    });
    ctx.draw(out);
    ctx.caption(m('V = π · r² · h'));
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)">'
      + '<div><b>גליל לדוגמה</b><span data-s="0" style="color:' + MAIN + '">' + m('12π') + '</span></div>'
      + '<div><b>רדיוס כפול</b><span data-s="1" style="color:' + ORANGE + '">?</span></div>'
      + '<div><b>גובה כפול</b><span data-s="2" style="color:' + GREEN + '">?</span></div></div>'
      + '<div data-ask style="margin-top:8px"></div>');
    var host = box.querySelector('[data-ask]'), cells = box.querySelectorAll('[data-s]');
    function reveal(i) {
      ctx.el('dg' + i).setAttribute('opacity', '1');
      ctx.el('dv' + i).setAttribute('opacity', '1');
      cells[i].innerHTML = '<bdi dir="ltr">' + items[i].v + '</bdi>';
    }
    function nextAsk(kb) {
      var list;
      if (stage === 0) {
        list = ask(ctx, host, 'הרדיוס גדל מ־' + ltr('2') + ' ל־' + ltr('4') + ' והגובה נשאר ' + ltr('3') + '. מה הנפח החדש?', [
          { t: '24π', f: 'זה ' + m('12π × 2') + '. הרדיוס מופיע בריבוע, ולכן הנפח לא גדל רק פי ' + m('2') + '.' },
          { t: '48π', c: true, f: 'נכון. ' + m('4² × 3 = 16 × 3 = 48') + ', כלומר פי ' + m('4') + ' מ־' + m('12π') + '.' },
          { t: '96π', f: 'זה פי ' + m('8') + '. פי ' + m('8') + ' היה קורה אם גם הגובה היה מוכפל, אבל הוא נשאר ' + m('3') + '.' }
        ], 'נפח אחרי הכפלת רדיוס', function (k) { reveal(1); stage = 1; nextAsk(k); });
      } else if (stage === 1) {
        list = ask(ctx, host, 'עכשיו הרדיוס חוזר ל־' + ltr('2') + ' והגובה גדל מ־' + ltr('3') + ' ל־' + ltr('6') + '. מה הנפח?', [
          { t: '48π', f: 'פי ' + m('4') + ' קורה רק לרדיוס. הגובה מופיע פעם אחת בנוסחה, ולכן הוא מכפיל רק פי ' + m('2') + '.' },
          { t: '18π', f: 'חיברת ' + m('12 + 6') + '. כשהגובה מוכפל, הנפח מוכפל ולא גדל בסכום הגובה.' },
          { t: '24π', c: true, f: 'נכון. ' + m('4 × 6 = 24') + ', כלומר פי ' + m('2') + ' מ־' + m('12π') + '.' }
        ], 'נפח אחרי הכפלת גובה', function (k) { reveal(2); stage = 2; nextAsk(k); });
      } else {
        list = ask(ctx, host, 'איזה גורם מכפיל את הנפח <b>פי 4</b> כשמכפילים אותו ב־' + ltr('2') + '?', [
          { t: 'הגובה, כי הוא בריבוע', f: 'הגובה אינו בריבוע. בשורה הקודמת גובה כפול נתן ' + m('24π') + ', רק פי ' + m('2') + '.' },
          { t: 'שניהם פי 4', f: 'רק אחד מהם. גובה כפול נתן ' + m('24π') + ', פי ' + m('2') + ' מ־' + m('12π') + '.' },
          { t: 'הרדיוס, כי הוא בריבוע', c: true, f: 'נכון. ' + m('(2r)² = 4r²') + ': רדיוס כפול נותן פי ' + m('4') + ', וגובה כפול נותן פי ' + m('2') + '.' }
        ], 'איזה גורם בריבוע', function () {
          ctx.say('רדיוס כפול, נפח פי ארבעה. גובה כפול, נפח פי שניים.', { mood: 'happy', attn: true });
          ctx.solved();
        });
      }
      if (kb && list) list[0].focus();
    }
    ctx.register('ask', host);
    nextAsk(false);
  }
  /* ---------- steps ---------- */
  var steps = [
    {
      mode: 'intro',
      tA: 'גליל הוא עיגול שחוזר על עצמו',
      sub: 'בכל שלב אפשר לגרור, ללחוץ על כפתורי + ו־\u2212 ועל כפתורי הבחירה, או להשתמש במקלדת: Tab, Enter, רווח וחיצים.',
      tip: 'שלום, אני אליהו. גליל הוא עיגול שחוזר על עצמו, שכבה אחרי שכבה.',
      emoji: '🥫',
      eq: m('V = π · r² · h'),
      note: 'מה סופרים כאן, שטח או נפח? נבנה גליל משכבות ונגלה.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'scene',
      tA: 'קוראים נכון את המידות',
      sub: 'בחר קו בכפתורים (Tab ו־Enter) ואחר כך את המקדם הנכון. הרדיוס הוא חצי מהקוטר.',
      tip: 'לפני שמציבים בנוסחה צריך לדעת איזה קו הוא מה. הגובה מאונך לבסיסים.',
      cue: 'השלם את שני התרגילים',
      cueDone: 'יפה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גליל עם ארבעה קווים מסומנים: א׳ רדיוס, ב׳ קוטר, ג׳ גובה, ד׳ אלכסון',
      nudge: { target: 'ask', text: 'בחר את הקו המתאים בכפתורים שמתחת לציור.' },
      setup: readScene
    },
    {
      mode: 'quiz',
      tA: 'מה נפח הגליל?',
      sub: 'קוטר ' + m('8') + ' ס״מ וגובה ' + m('3') + ' ס״מ.',
      tip: 'שים לב: נתון קוטר, והנוסחה צריכה רדיוס.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גליל עם קוטר 8 וגובה 3',
      setup: still([{ r: 4, h: 3, dl: 'd = 8', hl: 'h = 3' }]),
      win: 'נכון. רדיוס 4, שטח בסיס 16π, ונפח 48π סמ״ק.',
      wrongSay: 'חצה את הקוטר, ורק אחר כך העלה בריבוע.',
      opts: [
        { t: m('48π') + ' סמ״ק', c: true, f: m('r = 8 ÷ 2 = 4') + ', ' + m('4² = 16') + ' ו־' + m('16 × 3 = 48') + '. הנפח ' + m('48π') + ' סמ״ק.' },
        { t: m('192π') + ' סמ״ק', f: 'הצבת ' + m('8') + ' כרדיוס: ' + m('64 × 3 = 192') + '. הנוסחה דורשת רדיוס, ולכן מחלקים את ' + m('8') + ' ב־' + m('2') + '.' },
        { t: m('96π') + ' סמ״ק', f: 'חילקת נכון ל־' + m('r = 4') + ', אבל הכפלת את שטח הבסיס ' + m('16π') + ' פי ' + m('2') + ' ועוד פעם בגובה. הנפח הוא ' + m('16π × 3') + '.' },
        { t: m('24π') + ' סמ״ק', f: 'זה ' + m('8 × 3') + ', קוטר כפול גובה. חסרים החלוקה ל־' + m('r') + ' והריבוע.' }
      ],
      hints: ['מצא קודם את הרדיוס: ' + m('8 ÷ 2') + '.', 'שטח הבסיס הוא ' + m('π × r × r') + ', ואז מכפילים בגובה ' + m('3') + '.']
    },
    {
      mode: 'scene',
      tA: 'בונים גליל משכבות',
      sub: 'שנה רדיוס וגובה בכפתורי + ו־\u2212, בחיצים, או בגרירת הידית. כפתור "הצג שכבה נוספת" מראה שכבה אחרי שכבה.',
      tip: 'בנה לי שני גלילים שונים בנפח ' + m('36π') + ': ' + m('r = 3, h = 4') + ' ו־' + m('r = 2, h = 9') + '.',
      cue: 'בנה את שני הגלילים וענה על השאלה',
      cueDone: 'מעולה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גליל שנבנה משכבות עם ידית גובה אנכית',
      nudge: { target: 'stepper', text: 'לחץ על + ו־\u2212 כדי לשנות את הרדיוס והגובה.' },
      setup: layersScene
    },
    {
      mode: 'quiz',
      tA: 'מה נפח הגליל?',
      sub: 'רדיוס ' + m('3') + ' ס״מ וגובה ' + m('4') + ' ס״מ.',
      tip: 'חשוב על שכבה אחת, עיגול, ועל ארבע שכבות כאלה.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'גליל עם רדיוס 3 וגובה 4',
      setup: still([{ r: 3, h: 4, rl: 'r = 3', hl: 'h = 4' }]),
      win: 'נכון. שטח בסיס 9π, ארבע שכבות, 36π סמ״ק.',
      wrongSay: 'שטח הבסיס הוא r כפול r. אחר כך מכפילים בגובה.',
      opts: [
        { t: m('36π') + ' סמ״ק', c: true, f: m('3² = 9') + ' ו־' + m('9 × 4 = 36') + '. הנפח ' + m('36π') + ' סמ״ק.' },
        { t: m('12π') + ' סמ״ק', f: 'כפלת ' + m('3 × 4') + ' בלי ריבוע. שטח הבסיס הוא ' + m('3 × 3 = 9') + ', ולא ' + m('3') + '.' },
        { t: m('24π') + ' סמ״ק', f: 'זה ' + m('2π × 3 × 4') + ', שטח המעטפת בסמ״ר. נפח סופר בסיס כפול גובה.' },
        { t: m('144π') + ' סמ״ק', f: 'העלית בריבוע את כל המכפלה: ' + m('(3 × 4)² = 144') + '. הריבוע חל רק על הרדיוס.' }
      ],
      hints: ['שטח הבסיס הוא ' + m('π × 3 × 3') + '.', 'הכפל את ' + m('9π') + ' בארבע השכבות.']
    },
    {
      mode: 'scene',
      tA: 'מה קורה כשמכפילים?',
      sub: 'ענה בכפתורים, או עם Tab, חיצים ו־Enter. כל תשובה נכונה חושפת עוד גליל.',
      tip: 'נשווה: רדיוס כפול לעומת גובה כפול. מי משפיע יותר?',
      cue: 'ענה על שלוש השאלות',
      cueDone: 'ראית את ההבדל. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'שלושה גלילים: רדיוס 2 וגובה 3, רדיוס 4 וגובה 3, רדיוס 2 וגובה 6',
      nudge: { target: 'ask', text: 'בחר תשובה בכפתורים שמתחת לציור.' },
      setup: doubleScene
    },
    {
      mode: 'quiz',
      tA: 'פי כמה הנפח גדל?',
      sub: 'הרדיוס גדל מ־' + m('2') + ' ל־' + m('4') + ' והגובה נשאר ' + m('3') + '.',
      tip: 'חשב את שני הנפחים ובדוק את היחס ביניהם.',
      btn: 'המשך ←',
      aspect: [W, H],
      alt: 'שני גלילים: רדיוס 2 וגובה 3, ורדיוס 4 וגובה 3',
      setup: still([{ r: 2, h: 3, rl: 'r = 2', hl: 'h = 3' }, { r: 4, h: 3, rl: 'r = 4', hl: 'h = 3' }]),
      win: 'נכון. 12π הופך ל־48π, פי 4.',
      wrongSay: 'חשב כל נפח לחוד, ואז חלק.',
      opts: [
        { t: 'פי ' + m('4'), c: true, f: m('4 × 3 = 12') + ' הופך ל־' + m('16 × 3 = 48') + '. הרדיוס כפול והריבוע נותן פי ' + m('4') + '.' },
        { t: 'פי ' + m('2'), f: 'חשבת שהנפח משתנה ישר עם הרדיוס. הרדיוס בריבוע, ולכן הנפח גדל יותר.' },
        { t: 'פי ' + m('8'), f: 'פי ' + m('8') + ' היה נכון אם גם הגובה היה מוכפל, אבל הוא נשאר ' + m('3') + '.' },
        { t: 'פי ' + m('16'), f: 'העלית את הכפל בריבוע פעמיים. הריבוע חל פעם אחת: ' + m('2² = 4') + '.' }
      ],
      hints: ['הנפח הראשון: ' + m('2² × 3 = 12') + '.', 'הנפח השני: ' + m('4² × 3') + '. חלק אותו ב־' + m('12') + '.']
    },
    {
      mode: 'quiz',
      tA: 'מה גובה הגליל?',
      sub: 'נפח הגליל ' + m('96π') + ' סמ״ק ורדיוסו ' + m('4') + ' ס״מ. הציור אינו בקנה מידה.',
      tip: 'הפעם מחפשים גובה. הנפח הוא שטח הבסיס כפול הגובה.',
      btn: 'לסיכום ←',
      aspect: [W, H],
      alt: 'גליל עם רדיוס 4, נפח 96π וגובה לא ידוע, לא בקנה מידה',
      setup: still([{ r: 4, h: 6, dh: 5, rl: 'r = 4', hl: 'h = ?', vl: 'V = 96π' }]),
      win: 'נכון. 16π כפול h שווה 96π, ולכן h הוא 6.',
      wrongSay: 'מחלקים את הנפח בשטח הבסיס, ושטח הבסיס הוא r בריבוע.',
      opts: [
        { t: m('6') + ' ס״מ', c: true, f: m('16π × h = 96π') + ', ולכן ' + m('h = 96 ÷ 16 = 6') + '.' },
        { t: m('24') + ' ס״מ', f: 'חילקת ב־' + m('4') + ', ברדיוס. צריך לחלק בשטח הבסיס ' + m('4² = 16') + '.' },
        { t: m('12') + ' ס״מ', f: 'חילקת ב־' + m('8') + ', בקוטר. מחלקים ב־' + m('r²') + ', כלומר ב־' + m('16') + '.' },
        { t: m('80') + ' ס״מ', f: 'חיסרת ' + m('96 − 16') + '. הנפח הוא כפל של בסיס וגובה, אז מחלקים.' }
      ],
      hints: ['שטח הבסיס הוא ' + m('π × 4 × 4 = 16π') + '.', 'מה מכפילים ב־' + m('16') + ' כדי לקבל ' + m('96') + '?']
    },
    {
      mode: 'finish',
      tA: 'סיימת את משחק הגליל',
      sub: 'מוצאים r. מחשבים π · r². מכפילים בגובה. כותבים סמ״ק.',
      tip: 'כל הכבוד. עכשיו נפח גליל הוא לא סוד.',
      cue: 'אפשר לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'הנוסחה שגילית:',
      formula: m('V = π · r² · h') + ' בסמ״ק'
    }
  ];
  window.NoamGame.boot({
    slug: 'cylinder-volume-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'קריאת מידות', math: '(8 ÷ 2)² × 3' },
      { step: 4, name: 'נפח הגליל', math: 'π × 3² × 4' },
      { step: 6, name: 'שינוי רדיוס', math: '12π → 48π' },
      { step: 7, name: 'גובה מנפח', math: '96 ÷ 16' }
    ],
    bonus: {
      label: 'מכונת הנפח 🥫',
      closeLabel: 'סגור את המכונה',
      hint: 'חשב את מקדם π. השתמש בכפתורים −10, −1, +1, +10 או בחיצים, ובדוק.',
      setup: function (box, ctx) {
        var r = 3, h = 5, dia = false, val = 0, tries = 0;
        box.innerHTML = '<div class="bTitle">מכונת הנפח</div>'
          + '<div class="bSub">חשב את הנפח. כפתורי −10, −1, +1, +10 משנים את המקדם. במקלדת: חיצים ו־Page Up או Page Down, ו־Enter לבדיקה.</div>'
          + '<div class="bChip" data-ex style="text-align:center"></div>'
          + '<div style="display:flex;gap:6px;justify-content:center;align-items:center;flex-wrap:wrap" dir="ltr">'
          + '<button type="button" data-d="-10" class="bDice" aria-label="הפחת עשר">\u221210</button>'
          + '<button type="button" data-d="-1" class="bDice" aria-label="הפחת אחד">\u22121</button>'
          + '<bdi class="bChip" data-val tabindex="0" role="spinbutton" aria-label="מקדם π" aria-valuemin="0" aria-valuemax="400" dir="ltr" style="min-width:90px;text-align:center"></bdi>'
          + '<button type="button" data-d="1" class="bDice" aria-label="הוסף אחד">+1</button>'
          + '<button type="button" data-d="10" class="bDice" aria-label="הוסף עשר">+10</button></div>'
          + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
          + '<button type="button" class="bDice" data-check>בדוק</button>'
          + '<button type="button" class="bDice" data-new>🥫 תרגיל חדש</button></div>'
          + '<div class="bOk" data-out role="status" aria-live="polite" style="font-weight:700;line-height:1.6"></div>';
        var ex = box.querySelector('[data-ex]'), disp = box.querySelector('[data-val]'), out = box.querySelector('[data-out]');
        function paint() {
          disp.innerHTML = val + 'π';
          disp.setAttribute('aria-valuenow', String(val));
          disp.setAttribute('aria-valuetext', val + ' פאי');
        }
        function fresh() {
          r = 1 + Math.floor(Math.random() * 6);
          h = 1 + Math.floor(Math.random() * 10);
          dia = Math.random() < 0.4;
          val = 0;
          tries = 0;
          ex.innerHTML = (dia ? 'קוטר ' + ltr(String(2 * r)) : 'רדיוס ' + ltr(String(r))) + ' ס״מ, גובה ' + ltr(String(h)) + ' ס״מ. נפח בסמ״ק?';
          out.style.color = '';
          out.textContent = '';
          paint();
        }
        function add(d) { val = clamp(val + d, 0, 400); paint(); }
        function check() {
          var want = r * r * h, tips = [];
          tries += 1;
          if (val === want) {
            out.style.color = GREEN;
            out.innerHTML = 'נכון! ' + (dia ? ltr('r = ' + (2 * r) + ' ÷ 2 = ' + r) + '. ' : '') + ltr(r + '² × ' + h + ' = ' + want) + ', כלומר ' + ltr(want + 'π') + ' סמ״ק.';
            ctx.sfx('correct');
            ctx.burst(14);
            return;
          }
          ctx.sfx('error');
          out.style.color = '#c2234b';
          if (dia && val === 4 * r * r * h) tips.push('הצבת את הקוטר ' + ltr(String(2 * r)) + ' כרדיוס.');
          else if (val === r * h) tips.push('שכחת את הריבוע של הרדיוס.');
          else if (val === 2 * r * h) tips.push('זה שטח המעטפת, לא נפח.');
          else if (val === r * r) tips.push('זה רק שטח הבסיס. הכפל בגובה ' + ltr(String(h)) + '.');
          else tips.push('עוד לא. נסה שוב.');
          tips.push('בדיקות: קוטר, כלומר חצי ממנו הוא הרדיוס. ריבוע, כלומר הוא חל רק על הרדיוס. יחידה, כלומר נפח בסמ״ק.');
          out.innerHTML = tips.join(' ');
        }
        box.querySelectorAll('[data-d]').forEach(function (bt) {
          bt.addEventListener('click', function () { ctx.sfx('tick'); add(Number(bt.getAttribute('data-d'))); });
        });
        disp.addEventListener('keydown', function (ev) {
          var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[ev.key];
          if (d) { ev.preventDefault(); add(d); }
          else if (ev.key === 'Home') { ev.preventDefault(); val = 0; paint(); }
          else if (ev.key === 'End') { ev.preventDefault(); val = 400; paint(); }
          else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); check(); }
        });
        box.querySelector('[data-check]').addEventListener('click', check);
        box.querySelector('[data-new]').addEventListener('click', function () { ctx.sfx('click'); fresh(); });
        fresh();
      }
    }
  });
}());
