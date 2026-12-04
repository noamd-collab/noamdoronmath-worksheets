/**
 * העמודות והפיקטוגרמה — an engine game for grade 8, topic 17.
 *
 * The idea: one quantity can be shown as a table, as the height of a column
 * or as a row of symbols. The picture changes, the data does not. On an axis
 * you read the gap between marks, not the number of lines. In a pictogram you
 * multiply the number of symbols by the legend, and a half symbol is half of
 * the legend value. Columns are compared from zero.
 */
(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var INK = PAL.ink, MAIN = PAL.main;
  var BAD = '#b91c1c', MUTED = '#475569', GRID = '#cbd5e1', WARM = '#b45309';
  var MINUS = '\u2212';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
  function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function setAttrs(el, obj) {
    if (!el) return;
    Object.keys(obj).forEach(function (k) { el.setAttribute(k, obj[k]); });
  }
  function numT(x, y, size, fill, anchor, text, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + size
      + '" font-weight="700" fill="' + fill + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function heT(x, y, size, fill, anchor, text, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="' + size
      + '" font-weight="700" fill="' + fill + '" text-anchor="' + (anchor || 'middle') + '">' + text + '</text>';
  }
  function handleG(id, label, min, max, val, text, orient) {
    return '<g id="' + id + '" tabindex="0" role="slider" aria-label="' + label + '" aria-valuemin="' + min + '" aria-valuemax="' + max
      + '" aria-valuenow="' + val + '" aria-valuetext="' + text + '" aria-orientation="' + (orient || 'vertical') + '" style="cursor:grab">'
      + '<circle r="32" fill="transparent"/><circle r="11" fill="#fff" stroke="' + MAIN + '" stroke-width="4.5"/></g>';
  }
  /** Arrow keys, Page keys, Home and End. Every route calls the same setter. */
  function bindKeys(el, get, set, lo, hi, step, big) {
    el.addEventListener('keydown', function (e) {
      var d = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = step;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -step;
      else if (e.key === 'PageUp') d = big;
      else if (e.key === 'PageDown') d = -big;
      else if (e.key === 'Home') { e.preventDefault(); set(lo); return; }
      else if (e.key === 'End') { e.preventDefault(); set(hi); return; }
      if (!d) return;
      e.preventDefault();
      set(get() + d);
    });
  }
  /** items: [{ k, name, aria }], btns: [{ d, t, a }] (negatives first). */
  function stepperHtml(items, btns) {
    return '<div class="stepper" dir="ltr" style="align-self:stretch;gap:8px">' + items.map(function (it) {
      function btn(x) {
        return '<button type="button" data-k="' + it.k + '" data-delta="' + x.d + '" aria-label="' + x.a + ' ' + it.aria + '">' + x.t + '</button>';
      }
      return '<div class="unit" dir="ltr" style="gap:4px;padding:5px 4px"><span dir="rtl" style="font-family:Heebo,sans-serif;font-weight:800;font-size:13px;color:'
        + INK + ';min-width:54px;text-align:center">' + it.name + '</span>'
        + btns.filter(function (x) { return x.d < 0; }).map(btn).join('')
        + '<bdi class="var math" dir="ltr" data-val="' + it.k + '" style="min-width:44px"></bdi>'
        + btns.filter(function (x) { return x.d > 0; }).map(btn).join('') + '</div>';
    }).join('') + '</div>';
  }
  function bindSteppers(box, set) {
    box.querySelectorAll('[data-delta]').forEach(function (bt) {
      bt.addEventListener('click', function () { set(bt.getAttribute('data-k'), Number(bt.getAttribute('data-delta'))); });
    });
  }
  function cell(label, val) { return '<div><b>' + label + '</b><span class="math" dir="ltr" style="font-size:15px">' + val + '</span></div>'; }
  /* a book symbol; half = true draws half of the same fixed shape */
  function sym(x, y, half) {
    var w = half ? 16 : 32;
    return '<rect x="' + x + '" y="' + (y - 14) + '" width="' + w + '" height="28" rx="4" fill="' + MAIN + '" fill-opacity=".25" stroke="' + MAIN + '" stroke-width="2.5"/>'
      + (half ? '' : '<line x1="' + (x + 16) + '" y1="' + (y - 14) + '" x2="' + (x + 16) + '" y2="' + (y + 14) + '" stroke="' + MAIN + '" stroke-width="2"/>');
  }
  function symRow(x0, y, hv) {
    var s = '';
    for (var i = 0; i < Math.floor(hv / 2); i++) s += sym(x0 + 36 * i, y, false);
    if (hv % 2) s += sym(x0 + 36 * Math.floor(hv / 2), y, true);
    return s;
  }
  function words(hv) {
    var w = Math.floor(hv / 2), f = hv % 2;
    if (!w && !f) return 'אין סמלים';
    if (!w) return 'חצי סמל';
    return (w === 1 ? 'סמל שלם' : w + ' סמלים שלמים') + (f ? ' וחצי' : '');
  }
  /* ---------- scene A: choose the axis, build columns ---------- */
  var CLS = ['כיתה א׳', 'כיתה ב׳', 'כיתה ג׳'], TA = [10, 20, 30], XA = [110, 220, 330], BA = 262, HA = 216;
  function colScene(ctx) {
    var vals = [0, 0, 0], sc = 1, done = false, scBtn = {};
    var s = heT(201, 18, 14, INK, 'middle', 'ספרים שנקראו בכל כיתה')
      + heT(6, 42, 12, MUTED, 'start', 'מספר ספרים');
    for (var k = 0; k <= 6; k++) {
      s += '<line id="gl' + k + '" x1="52" x2="384" stroke="' + GRID + '" stroke-width="1"/>' + numT(44, 0, 12, MUTED, 'end', '', 'gt' + k);
    }
    CLS.forEach(function (c, i) {
      s += '<rect id="bar' + i + '" x="' + (XA[i] - 28) + '" width="56" fill="' + MAIN + '" fill-opacity=".3" stroke="' + MAIN + '" stroke-width="2.5"/>'
        + numT(XA[i], 0, 17, INK, 'middle', '', 'val' + i) + heT(XA[i], 282, 14, INK, 'middle', c);
    });
    s += '<line x1="52" y1="' + BA + '" x2="384" y2="' + BA + '" stroke="' + INK + '" stroke-width="2.5"/>';
    CLS.forEach(function (c, i) {
      s += handleG('h' + i, 'גובה העמודה של ' + c + ', מספר הספרים. חצים משנים אותו', 0, 60, 0, '0 ספרים');
    });
    ctx.draw(s);
    var box = ctx.extra('<div style="font-weight:800;font-size:13px;text-align:center;margin-bottom:4px">טבלת הנתונים: מספר הספרים שנקראו</div>'
      + '<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)">'
      + CLS.map(function (c, i) { return cell(c, TA[i]); }).join('') + '</div>'
      + '<div style="margin-top:8px">' + stepperHtml(CLS.map(function (c, i) { return { k: i, name: c, aria: 'מספר הספרים של ' + c }; }), [
        { d: -10, t: MINUS + '10', a: 'הקטן ב־10' }, { d: -1, t: MINUS + '1', a: 'הקטן ב־1' },
        { d: 1, t: '+1', a: 'הגדל ב־1' }, { d: 10, t: '+10', a: 'הגדל ב־10' }]) + '</div>');
    ctx.register('controls', box);
    function render() {
      var pu = HA / (6 * sc);
      for (var k = 0; k <= 6; k++) {
        var y = BA - k * HA / 6;
        setAttrs(ctx.el('gl' + k), { y1: y, y2: y });
        var t = ctx.el('gt' + k);
        setAttrs(t, { y: y + 4 });
        t.textContent = k * sc;
      }
      CLS.forEach(function (c, i) {
        var h = vals[i] * pu, ov = h > HA, hh = Math.min(h, HA), y = BA - hh;
        setAttrs(ctx.el('bar' + i), { y: y, height: hh, 'stroke-dasharray': ov ? '7 4' : 'none' });
        ctx.el('h' + i).setAttribute('transform', 'translate(' + XA[i] + ' ' + y + ')');
        setAttrs(ctx.el('h' + i), { 'aria-valuenow': vals[i], 'aria-valuetext': vals[i] + ' ספרים' + (ov ? ', גולש מעל הציר' : '') });
        var v = ctx.el('val' + i);
        setAttrs(v, { x: XA[i], y: Math.max(32, y - 18) });
        v.textContent = vals[i] + (ov ? ' ▲' : '');
        box.querySelector('[data-val="' + i + '"]').textContent = vals[i];
      });
      ctx.caption('הציר מגיע עד ' + m('6 × ' + sc + ' = ' + (6 * sc)));
      Object.keys(scBtn).forEach(function (v) {
        var on = Number(v) === sc;
        if (on) scBtn[v].removeAttribute('data-ghost'); else scBtn[v].setAttribute('data-ghost', '');
        scBtn[v].setAttribute('aria-pressed', String(on));
      });
    }
    function defaultNote() {
      var cap = 6 * sc;
      if (done) ctx.note('שינית משהו אחרי שהצלחת. לחץ שוב על "בדוק" כדי לאשר את המצב החדש.');
      else if (cap < 30) ctx.note('הציר מגיע רק עד ' + m(String(cap)) + ', אבל בטבלה יש כמות של ' + m('30') + '. הכמות לא נכנסת, והעמודה הגולשת מסומנת ב־▲. בחר מרווח גדול יותר. הכמויות לא השתנו, רק גובה הציור.');
      else if (sc === 10) ctx.note('מרווח של ' + m('10') + ' תקף, והציר מגיע עד ' + m('60') + '. העמודה הגבוהה מגיעה לחצי גובה הציר, ולכן מרווח קטן יותר מאפשר השוואה נוחה יותר.');
      else ctx.note('הציר מגיע עד ' + m(String(cap)) + '. הגובה במרווחים כפול ערך המרווח נותן את הכמות. בנה את העמודות לפי הטבלה ולחץ "בדוק".');
    }
    function setVal(i, v) {
      i = Number(i);
      var nv = clamp(v, 0, 60);
      if (nv !== vals[i]) { vals[i] = nv; ctx.sfx('tick'); }
      render();
      defaultNote();
    }
    function setSc(v) { sc = v; ctx.sfx('click'); render(); defaultNote(); }
    [1, 2, 5, 10].forEach(function (v) {
      scBtn[v] = ctx.button('מרווח של ' + v, function () { setSc(v); }, { id: 'sc' + v, target: 'scale' });
    });
    bindSteppers(box, function (k, d) { setVal(k, vals[Number(k)] + d); });
    CLS.forEach(function (c, i) {
      bindKeys(ctx.el('h' + i), function () { return vals[i]; }, function (v) { setVal(i, v); }, 0, 60, 1, 5);
    });
    var which = -1;
    ctx.drag(ctx.svg, {
      start: function (x, y) {
        which = -1;
        if (y < 30) return;
        var best = 0;
        XA.forEach(function (cx, i) { if (Math.abs(x - cx) < Math.abs(x - XA[best])) best = i; });
        which = best;
      },
      move: function (x, y) {
        if (which < 0) return;
        setVal(which, Math.round((BA - y) / (HA / (6 * sc))));
      }
    });
    ctx.button('בדוק', function () {
      var cap = 6 * sc;
      if (cap < 30) {
        ctx.sfx('error');
        ctx.note(m('6 × ' + sc + ' = ' + cap) + ', והכמות הגדולה בטבלה היא ' + m('30') + '. לא כל הנתונים נכנסים לציר, ולכן בחר מרווח גדול יותר.');
        return;
      }
      var bad = CLS.filter(function (c, i) { return vals[i] !== TA[i]; });
      if (bad.length) {
        ctx.sfx('error');
        ctx.note('הציר מתאים, אבל העמודות עדיין לא תואמות לטבלה. בדוק את: ' + bad.join(', ') + '. קרא את הגובה לפי מרווחים: מספר המרווחים כפול ' + m(String(sc)) + '.');
        return;
      }
      ctx.sfx('correct');
      ctx.note(sc === 10
        ? m('6 × 10 = 60') + ', ולכן כל הנתונים נכנסים. זה תקף, אך העמודה הגבוהה מגיעה רק לחצי גובה הציר, ומרווח של ' + m('5') + ' נוח יותר להשוואה.'
        : m('6 × 5 = 30') + ', ולכן כל הנתונים נכנסים. גובה במרווחים כפול ' + m('5') + ' נותן את הכמות: ' + m('2 × 5 = 10') + ', ' + m('4 × 5 = 20') + ', ' + m('6 × 5 = 30') + '.', 'good');
      if (!done) { done = true; ctx.burst(16); ctx.solved(); }
    }, { id: 'chk', target: 'check' });
    render();
    defaultNote();
  }
  /* ---------- scene B: build a pictogram ---------- */
  var DAYS = ['יום שני', 'יום שלישי', 'יום רביעי'], TB = [7, 4, 10], LEG = 6, RY = [64, 106, 148], SX = 92;
  var CX = [140, 235, 330], CBASE = 336, CPX = 3;
  function pictScene(ctx) {
    var h = [2, 2, 2], done = false;
    var s = heT(201, 22, 14, INK, 'middle', 'כל סמל מייצג ' + LEG + ' ספרים') + sym(30, 20, false)
      + '<line x1="14" y1="172" x2="388" y2="172" stroke="' + GRID + '" stroke-width="1.5"/>'
      + heT(201, 192, 13, INK, 'middle', 'אותם נתונים בעמודות, מרווח של 3 ספרים')
      + '<g id="sy"></g>';
    DAYS.forEach(function (d, i) {
      s += heT(6, RY[i] + 5, 13, INK, 'start', d);
    });
    for (var t = 0; t <= 36; t += 3) {
      var gy = CBASE - t * CPX;
      s += '<line x1="62" y1="' + gy + '" x2="384" y2="' + gy + '" stroke="' + GRID + '" stroke-width="' + (t % 6 ? 0.6 : 1) + '"/>'
        + (t % 6 ? '' : numT(56, gy + 4, 11, MUTED, 'end', t));
    }
    s += '<line x1="62" y1="' + CBASE + '" x2="384" y2="' + CBASE + '" stroke="' + INK + '" stroke-width="2.5"/><g id="mc"></g>';
    DAYS.forEach(function (d, i) {
      s += heT(CX[i], 354, 12, INK, 'middle', d)
        + handleG('h' + i, 'כמות הסמלים בשורת ' + d + ', בחצאי סמלים. חצים משנים אותה', 0, 12, 2, 'סמל שלם אחד');
    });
    ctx.draw(s);
    var box = ctx.extra('<div class="sceneStrip" style="grid-template-columns:repeat(3,1fr)">'
      + DAYS.map(function (d, i) { return '<div><b>' + d + '</b><span style="font-size:13px" data-w="' + i + '"></span></div>'; }).join('') + '</div>'
      + '<div style="font-weight:800;font-size:13px;text-align:center;margin:6px 0 4px">טבלה: ספרים שנקראו ' + DAYS.map(function (d, i) { return d + ' ' + [21, 12, 30][i]; }).join(', ') + '</div>'
      + stepperHtml(DAYS.map(function (d, i) { return { k: i, name: d, aria: 'בשורת ' + d }; }), [
        { d: -2, t: MINUS + '1', a: 'הסר סמל שלם' }, { d: -1, t: MINUS + '0.5', a: 'הסר חצי סמל' },
        { d: 1, t: '+0.5', a: 'הוסף חצי סמל' }, { d: 2, t: '+1', a: 'הוסף סמל שלם' }]));
    ctx.register('controls', box);
    function render() {
      ctx.el('sy').innerHTML = h.map(function (hv, i) { return symRow(SX, RY[i], hv); }).join('');
      ctx.el('mc').innerHTML = h.map(function (hv, i) {
        var q = hv * LEG / 2, ht = q * CPX;
        return '<rect x="' + (CX[i] - 26) + '" y="' + (CBASE - ht) + '" width="52" height="' + ht + '" fill="' + MAIN + '" fill-opacity=".3" stroke="' + MAIN + '" stroke-width="2.5"/>'
          + numT(CX[i], CBASE - ht - 6, 14, INK, 'middle', q);
      }).join('');
      h.forEach(function (hv, i) {
        var g = ctx.el('h' + i);
        g.setAttribute('transform', 'translate(' + (SX + 18 * hv + 14) + ' ' + RY[i] + ')');
        setAttrs(g, { 'aria-valuenow': hv, 'aria-valuetext': words(hv) });
        box.querySelector('[data-val="' + i + '"]').textContent = hv / 2;
        box.querySelector('[data-w="' + i + '"]').textContent = words(hv);
      });
      ctx.caption('הכמויות בפיקטוגרמה: ' + m(h.map(function (hv) { return hv * LEG / 2; }).join(', ')));
    }
    function defaultNote() {
      if (done) ctx.note('שינית משהו אחרי שהצלחת. לחץ שוב על "בדוק פיקטוגרמה" כדי לאשר את המצב החדש.');
      else ctx.note('סמל אחד שווה ' + m(String(LEG)) + ' ספרים, וחצי סמל שווה ' + m('3') + '. בנה לכל יום את מספר הסמלים שנותן את הכמות שבטבלה, ולחץ "בדוק פיקטוגרמה".');
    }
    function setH(i, v) {
      i = Number(i);
      var nv = clamp(v, 0, 12);
      if (nv !== h[i]) { h[i] = nv; ctx.sfx('tick'); }
      render();
      defaultNote();
    }
    bindSteppers(box, function (k, d) { setH(k, h[Number(k)] + d); });
    DAYS.forEach(function (d, i) {
      bindKeys(ctx.el('h' + i), function () { return h[i]; }, function (v) { setH(i, v); }, 0, 12, 1, 2);
    });
    var which = -1;
    ctx.drag(ctx.svg, {
      start: function (x, y) {
        which = -1;
        if (y > 170) return;
        var best = 0;
        RY.forEach(function (cy, i) { if (Math.abs(y - cy) < Math.abs(y - RY[best])) best = i; });
        which = best;
      },
      move: function (x) {
        if (which < 0) return;
        setH(which, Math.round((x - SX - 14) / 18));
      }
    });
    ctx.button('בדוק פיקטוגרמה', function () {
      var bad = [];
      DAYS.forEach(function (d, i) {
        if (h[i] === TB[i]) return;
        var q = h[i] * LEG / 2, want = TB[i] * LEG / 2;
        bad.push(d + ': הציור מייצג ' + m(String(q)) + ' ספרים, ובטבלה ' + m(String(want)) + '. ' + (q < want ? 'חסרים' : 'יש עודף של') + ' ' + m(String(Math.abs(want - q))) + ' ספרים.');
      });
      if (bad.length) {
        ctx.sfx('error');
        ctx.note(bad.join(' ') + ' הכמות היא מספר הסמלים כפול ' + m(String(LEG)) + '.');
        return;
      }
      ctx.sfx('correct');
      ctx.note(m('3.5 × 6 = 21') + ', ' + m('2 × 6 = 12') + ', ' + m('5 × 6 = 30') + '. חצי סמל הוא ' + m('3') + ' ספרים, ולכן ' + m('3 × 6 + 3 = 21') + '. השוואה: ביום שני יש ' + m('9') + ' ספרים יותר מיום שלישי, סמל וחצי: ' + m('1.5 × 6 = 9') + '.', 'good');
      if (!done) { done = true; ctx.burst(16); ctx.solved(); }
    }, { id: 'chk', target: 'check' });
    render();
    defaultNote();
  }
  /* ---------- pictures for questions ---------- */
  function axisPicture(ctx) {
    var s = heT(201, 22, 14, INK, 'middle', 'ציר עם ארבעה מרווחים שווים'), BASE = 196, IV = 38;
    for (var k = 0; k <= 4; k++) {
      var y = BASE - k * IV;
      s += '<line x1="100" y1="' + y + '" x2="300" y2="' + y + '" stroke="' + GRID + '" stroke-width="1.5"/>'
        + (k === 0 || k === 4 ? numT(92, y + 4, 14, INK, 'end', k === 0 ? 0 : 20) : '');
    }
    s += '<rect x="170" y="' + (BASE - 3 * IV) + '" width="60" height="' + (3 * IV) + '" fill="' + MAIN + '" fill-opacity=".3" stroke="' + MAIN + '" stroke-width="2.5"/>'
      + '<line x1="100" y1="' + BASE + '" x2="300" y2="' + BASE + '" stroke="' + INK + '" stroke-width="2.5"/>'
      + heT(201, 218, 13, INK, 'middle', 'עמודה אחת');
    ctx.draw(s);
  }
  function legendRows(rows) {
    return function (ctx) {
      var s = heT(201, 20, 14, INK, 'middle', 'כל ספר מצויר מייצג 6 ספרים');
      rows.forEach(function (r, i) {
        var y = 56 + i * 42;
        s += heT(6, y + 5, 13, INK, 'start', r.n) + symRow(92, y, r.hv);
      });
      ctx.draw(s);
    };
  }
  var steps = [
    {
      mode: 'intro',
      tA: 'עמודות ופיקטוגרמות',
      sub: 'אותה כמות, בטבלה, בעמודה ובסמלים. מרווחי ציר, מקרא וחצי סמל.',
      tip: 'שלום, אני אליהו. הטבלה מספרת כמה יש. נבחר ציר ומקרא שמציגים בדיוק את אותה כמות. גם כשמשנים את הציור, הנתון לא משתנה.',
      emoji: '📊',
      eq: m('3.5 × 6 = 21'),
      note: 'בציר קוראים מרווחים, לא קווים. בפיקטוגרמה מכפילים מספר סמלים בערך שבמקרא, וחצי סמל שווה חצי מהערך. בכל תרגיל אפשר לגרור, ללחוץ על כפתורי הפלוס והמינוס, או להשתמש במקלדת: Tab עובר בין הפקדים, חיצים משנים ערך, ו־Enter או רווח מפעילים כפתור.',
      cue: 'לחץ כדי להתחיל',
      btn: 'בוא נתחיל ←'
    },
    {
      mode: 'quiz',
      tA: 'מרווחים ולא קווים',
      sub: 'בציר מסומנים ' + m('0') + ' ו־' + m('20') + ', וביניהם ארבעה מרווחים שווים. העמודה מגיעה למרווח השלישי מעל ' + m('0') + '. כמה פריטים היא מייצגת?',
      tip: 'קודם מצא כמה שווה מרווח אחד, ורק אחר כך ספור מרווחים.',
      btn: 'המשך ←',
      aspect: [402, 232],
      alt: 'ציר אנכי שמסומנים עליו אפס ועשרים, עם ארבעה מרווחים שווים ביניהם, ועמודה אחת שעולה עד המרווח השלישי',
      setup: axisPicture,
      win: 'נכון. כל מרווח שווה ערך קבוע, והכמות היא מספר המרווחים כפול הערך.',
      wrongSay: 'חשב כמה שווה מרווח אחד, ואז הכפל במספר המרווחים.',
      opts: [
        { t: m('15'), c: true, f: 'נכון: ' + m('20 ÷ 4 = 5') + ' לכל מרווח, ו־' + m('3 × 5 = 15') + '.' },
        { t: m('3'), f: 'ספרת מרווחים בלי להכפיל בערך שלהם. כל מרווח הוא ' + m('5') + ' פריטים.' },
        { t: m('12'), f: 'השתמשת בחמש נקודות הסימון כמספר המרווחים. בין חמש נקודות יש ארבעה מרווחים, ולכן ' + m('20 ÷ 4 = 5') + '.' },
        { t: m('20'), f: 'זה הערך במרווח הרביעי. העמודה נעצרת במרווח השלישי.' }
      ],
      hints: [
        'הסתכל על הציר: כמה מרווחים שווים יש בין ' + m('0') + ' ל־' + m('20') + '?',
        'חלק את ' + m('20') + ' במספר המרווחים כדי לקבל ערך של מרווח אחד.',
        'מרווח אחד הוא ' + m('5') + '. העמודה מגיעה למרווח השלישי, ולכן חשב ' + m('3 × 5') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'בוחרים ציר ובונים עמודות',
      sub: 'בטבלה: כיתה א׳ ' + m('10') + ', כיתה ב׳ ' + m('20') + ', כיתה ג׳ ' + m('30') + ' ספרים. לציר שישה מרווחים שווים מעל ' + m('0') + '. בחר ערך למרווח בכפתורים, ובנה את העמודות בגרירה, בכפתורי הפלוס והמינוס או בחיצי המקלדת. לחץ "בדוק".',
      tip: 'בחר ערך למרווח כך שהציר יגיע לכמות הגדולה בטבלה. שינוי הציר משנה את גובה הציור, לא את הכמויות.',
      cue: 'בחר מרווח, בנה את שלוש העמודות ולחץ "בדוק"',
      cueDone: 'הציר והעמודות תואמים לטבלה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 296],
      alt: 'דיאגרמת עמודות לשלוש כיתות עם ציר אנכי בן שישה מרווחים שווים. אפשר לשנות את ערך המרווח ואת גובה כל עמודה',
      nudge: { target: 'controls', text: 'בחר ערך למרווח, ואז קבע את גובה כל עמודה לפי הטבלה בכפתורי הפלוס והמינוס.' },
      setup: colScene
    },
    {
      mode: 'quiz',
      tA: 'ציר מתאים',
      sub: 'לציר שישה מרווחים שווים, והכמות הגדולה ביותר היא ' + m('30') + '. מהו הערך הקטן ביותר למרווח מבין האפשרויות, כך שכל הנתונים ייכנסו?',
      tip: 'הציר מגיע עד שישה כפול ערך מרווח. מתי זה לפחות שלושים?',
      btn: 'המשך ←',
      win: 'נכון. זה הקטן ביותר שמספיק, ולכן הוא מנצל את הגובה היטב.',
      wrongSay: 'חשב עד איזה ערך מגיע הציר בכל אפשרות: שישה כפול ערך המרווח.',
      opts: [
        { t: m('5'), c: true, f: 'נכון: ' + m('6 × 5 = 30') + '. הציר מגיע בדיוק לכמות הגדולה.' },
        { t: m('1'), f: 'הציר יגיע רק עד ' + m('6 × 1 = 6') + '. הכמות ' + m('30') + ' לא תיכנס.' },
        { t: m('2'), f: 'הציר יגיע עד ' + m('6 × 2 = 12') + ' בלבד. צריך להגיע לפחות ל־' + m('30') + '.' },
        { t: m('10'), f: 'זה קנה מידה תקף, כי ' + m('6 × 10 = 60') + ', אבל השאלה מבקשת את הקטן ביותר שמספיק. גם ' + m('5') + ' מכיל את ' + m('30') + ' ומנצל יותר גובה.' }
      ],
      hints: [
        'לכל אפשרות חשב עד איזה ערך מגיע הציר.',
        'הציר מגיע עד שישה כפול ערך המרווח. בדוק איזו אפשרות מגיעה לפחות ל־' + m('30') + '.',
        'חשב ' + m('6 × 1') + ', ' + m('6 × 2') + ' ו־' + m('6 × 5') + ', ובחר את הקטן שמגיע ל־' + m('30') + '.'
      ]
    },
    {
      mode: 'scene',
      tA: 'בונים פיקטוגרמה',
      sub: 'המקרא: סמל ספר אחד שווה ' + m('6') + ' ספרים. לפי הטבלה, בנה לכל יום שורת סמלים: גרור את הידית שבקצה השורה, לחץ על "הוסף חצי סמל" ו"הסר חצי סמל", או השתמש בחיצי המקלדת. לחץ "בדוק פיקטוגרמה".',
      tip: 'כמה סמלים צריך כדי לקבל את הכמות? חצי סמל שווה חצי מהמקרא. למטה תראה את אותן כמויות בעמודות.',
      cue: 'בנה את שלוש השורות ולחץ "בדוק פיקטוגרמה"',
      cueDone: 'הפיקטוגרמה תואמת לטבלה. אפשר להמשיך ←',
      btn: 'המשך ←',
      aspect: [402, 362],
      alt: 'פיקטוגרמה של שלושה ימים, שורת סמלי ספר לכל יום, עם מקרא של סמל אחד לששה ספרים, ומתחתיה עמודות שמראות את אותן כמויות במרווחים של שלושה',
      nudge: { target: 'controls', text: 'כל סמל שווה שישה ספרים. חלק את הכמות בטבלה בשש כדי לדעת כמה סמלים צריך.' },
      setup: pictScene
    },
    {
      mode: 'quiz',
      tA: 'חצי סמל במקרא',
      sub: 'כל ספר מצויר מייצג ' + m('6') + ' ספרים. ביום שני שלושה ספרים מצוירים וחצי. כמה ספרים נקראו?',
      tip: 'כמה שווים שלושה סמלים שלמים, וכמה שווה חצי סמל?',
      btn: 'המשך ←',
      aspect: [402, 100],
      alt: 'פיקטוגרמה: מקרא של סמל אחד לששה ספרים, ושורה של יום שני עם שלושה סמלי ספר שלמים וחצי סמל',
      setup: legendRows([{ n: 'יום שני', hv: 7 }]),
      win: 'נכון. חצי סמל שווה חצי מערך המקרא, כלומר ' + m('3') + ' ספרים.',
      wrongSay: 'הכפל את הסמלים השלמים בערך המקרא, ואז הוסף את הערך של החצי.',
      opts: [
        { t: m('21'), c: true, f: 'נכון: ' + m('3 × 6 + 3 = 21') + '.' },
        { t: m('24'), f: 'ספרת גם חצי סמל כשלם. החצי מייצג ' + m('3') + ' ולא ' + m('6') + '.' },
        { t: m('18'), f: 'ספרת שלושה סמלים שלמים והתעלמת מחצי הסמל. יש להוסיף ' + m('3') + '.' },
        { t: m('3.5'), f: 'זה מספר הסמלים, לא מספר הספרים. צריך להכפיל בערך המקרא ' + m('6') + '.' }
      ],
      hints: [
        'הסתכל במקרא: כמה ספרים שווה סמל אחד שלם?',
        'חשב את שלושת הסמלים השלמים, ואז הוסף את הערך של חצי סמל.',
        'שלושה סמלים הם ' + m('3 × 6 = 18') + '. חצי סמל הוא חצי מ־' + m('6') + '.'
      ]
    },
    {
      mode: 'quiz',
      tA: 'משווים באותו מקרא',
      sub: 'כל סמל מייצג ' + m('6') + ' ספרים. ביום שני ' + m('3.5') + ' סמלים וביום שלישי ' + m('2') + ' סמלים. בכמה ספרים יום שני גדול מיום שלישי?',
      tip: 'שאלו בכמה ספרים, ולכן התשובה צריכה להיות בספרים ולא בסמלים.',
      btn: 'לסיכום ←',
      aspect: [402, 140],
      alt: 'פיקטוגרמה: מקרא של סמל אחד לששה ספרים. ביום שני שלושה סמלים וחצי, וביום שלישי שני סמלים',
      setup: legendRows([{ n: 'יום שני', hv: 7 }, { n: 'יום שלישי', hv: 4 }]),
      win: 'נכון. אותו מקרא מאפשר להשוות: ההפרש בסמלים כפול ערך המקרא.',
      wrongSay: 'מצא את ההפרש בסמלים ואז הפוך אותו לספרים בעזרת המקרא.',
      opts: [
        { t: m('9'), c: true, f: 'נכון: ההפרש ' + m('1.5') + ' סמלים, ולכן ' + m('1.5 × 6 = 9') + '. וגם ' + m('21 ' + MINUS + ' 12 = 9') + '.' },
        { t: m('1.5'), f: 'מצאת את ההפרש בסמלים, אבל השאלה מבקשת ספרים. הכפל ב־' + m('6') + '.' },
        { t: m('3'), f: 'הכפלת את ההפרש ב־' + m('2') + ', אבל ' + m('2') + ' הוא מספר הסמלים ביום שלישי, לא ערך המקרא.' },
        { t: m('33'), f: 'חיברת ' + m('21') + ' ו־' + m('12') + '. כדי לשאול בכמה גדול יותר מחסרים.' }
      ],
      hints: [
        'כדי לשאול בכמה גדול יותר, פועלים בחיסור. כמה סמלים יותר יש ביום שני?',
        'המר את ההפרש מסמלים לספרים בעזרת המקרא.',
        'ההפרש הוא ' + m('3.5 ' + MINUS + ' 2') + ' סמלים. הכפל אותו ב־' + m('6') + '.'
      ]
    },
    {
      mode: 'finish',
      tA: 'סיימת: עמודות וסמלים',
      sub: 'קראת ערך למרווח, בחרת ציר שמכיל את הנתונים, ובנית ופירשת סמלים וחצאי סמלים.',
      tip: 'כל הכבוד. לפני שקוראים גרף, בודקים מה שווה מרווח, ומה שווה סמל.',
      cue: 'אפשר לתרגל או לשחק שוב',
      btn: 'שחק שוב ↻',
      finalLead: 'כמות מוצאים בציר לפי מרווחים, ובפיקטוגרמה לפי מקרא:',
      formula: 'מספר מרווחים × ערך מרווח, וגם מספר סמלים × ערך סמל: ' + m('3.5 × 6 = 21')
    }
  ];
  window.NoamGame.boot({
    slug: 'column-pictogram-grade8',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 1, name: 'קריאת ערך למרווח', math: '3 × 5 = 15' },
      { step: 3, name: 'בחירת ציר שמכיל את הנתונים', math: '6 × 5 = 30' },
      { step: 5, name: 'חצי סמל במקרא', math: '3 × 6 + 3 = 21' },
      { step: 6, name: 'השוואה בפיקטוגרמה', math: '1.5 × 6 = 9' }
    ],
    bonus: {
      label: 'סמלים וצירים 🎲',
      closeLabel: 'סגור את הבונוס',
      hint: 'שני תרגילים קצרים: קריאת סמלים וחצאים, ובחירת ציר.',
      setup: function (box, ctx) {
        var q = null, guess = 0, axQ = null;
        function newSym() {
          var L = [2, 4, 6][rnd(0, 2)], hv = rnd(1, 10);
          q = { L: L, hv: hv, ans: hv * L / 2 };
          guess = 0;
        }
        function newAx() { axQ = { M: rnd(5, 60) }; }
        box.innerHTML = '<div class="bTitle">סמלים וצירים</div>'
          + '<div class="bSub" data-sub></div>'
          + '<div class="stepper" dir="ltr"><div class="unit" dir="ltr" style="gap:4px;padding:5px 4px">'
          + '<button type="button" data-d="-5" aria-label="הקטן ב־5 ספרים">' + MINUS + '5</button>'
          + '<button type="button" data-d="-1" aria-label="הקטן בספר אחד">' + MINUS + '1</button>'
          + '<bdi class="var math" dir="ltr" data-g style="min-width:44px"></bdi>'
          + '<button type="button" data-d="1" aria-label="הגדל בספר אחד">+1</button>'
          + '<button type="button" data-d="5" aria-label="הגדל ב־5 ספרים">+5</button></div></div>'
          + '<div class="bOk" data-ok role="status" hidden></div>'
          + '<button type="button" class="bDice" data-check style="min-height:44px;min-width:44px">בדוק</button>'
          + '<button type="button" class="bDice" data-roll style="min-height:44px;min-width:44px">🎲 תרגיל חדש</button>'
          + '<div class="bSub" data-axsub style="margin-top:10px"></div>'
          + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">'
          + [1, 2, 5, 10].map(function (v) { return '<button type="button" class="bDice" data-ax="' + v + '" style="min-height:44px;min-width:44px">מרווח של ' + v + '</button>'; }).join('')
          + '</div><div class="bOk" data-axok role="status" hidden></div>';
        var sub = box.querySelector('[data-sub]'), gEl = box.querySelector('[data-g]'), ok = box.querySelector('[data-ok]');
        var axsub = box.querySelector('[data-axsub]'), axok = box.querySelector('[data-axok]');
        function bd(t) { return '<bdi class="math" dir="ltr">' + t + '</bdi>'; }
        function show() {
          sub.innerHTML = 'כל סמל מייצג ' + bd(q.L) + ' ספרים. בשורה ' + bd(q.hv) + ' חצאי סמלים. כמה ספרים השורה מייצגת?';
          gEl.textContent = guess;
          ok.hidden = true;
          axsub.innerHTML = 'לציר שישה מרווחים שווים והכמות הגדולה היא ' + bd(axQ.M) + '. איזה ערך למרווח מתאים?';
          axok.hidden = true;
        }
        box.querySelectorAll('[data-d]').forEach(function (b) {
          b.addEventListener('click', function () {
            guess = clamp(guess + Number(b.getAttribute('data-d')), 0, 60);
            ctx.sfx('click');
            gEl.textContent = guess;
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          ok.hidden = false;
          if (guess === q.ans) {
            ctx.sfx('correct');
            ok.style.color = PAL.good;
            ok.innerHTML = 'נכון! ' + bd(q.hv + ' × ' + (q.L / 2) + ' = ' + q.ans) + ': כל חצי סמל שווה ' + bd(q.L / 2) + ' ספרים.';
            return;
          }
          ctx.sfx('error');
          ok.style.color = BAD;
          if (guess === q.hv) ok.textContent = 'ספרת חצאי סמלים כאילו כל אחד הוא ספר. כל חצי סמל שווה חצי מערך המקרא.';
          else if (guess === q.hv * q.L) ok.textContent = 'עיגלת כל חצי סמל לסמל שלם. חצי סמל שווה רק חצי מערך המקרא.';
          else if (guess * 2 === q.hv) ok.textContent = 'זה מספר הסמלים, בלי המקרא. הכפל בערך של סמל אחד.';
          else ok.textContent = 'נסה שוב: חצי סמל שווה חצי מערך המקרא, ולכן כמות החצאים כפול חצי המקרא.';
        });
        box.querySelector('[data-roll]').addEventListener('click', function () { ctx.sfx('click'); newSym(); newAx(); show(); });
        box.querySelectorAll('[data-ax]').forEach(function (b) {
          b.addEventListener('click', function () {
            var v = Number(b.getAttribute('data-ax')), cap = 6 * v, best = [1, 2, 5, 10].filter(function (x) { return 6 * x >= axQ.M; })[0];
            axok.hidden = false;
            if (cap < axQ.M) {
              ctx.sfx('error');
              axok.style.color = BAD;
              axok.innerHTML = 'הציר מגיע רק עד ' + bd('6 × ' + v + ' = ' + cap) + ', והכמות ' + bd(axQ.M) + ' לא נכנסת.';
            } else {
              ctx.sfx('correct');
              axok.style.color = PAL.good;
              axok.innerHTML = 'מתאים: ' + bd('6 × ' + v + ' = ' + cap) + '. ' + (v === best ? 'וזה גם הנוח ביותר מבין האפשרויות.' : 'המלצה נפרדת: מרווח של ' + bd(best) + ' מנצל את הציר טוב יותר.');
            }
          });
        });
        newSym();
        newAx();
        show();
      }
    }
  });
}());
