(function () {
  'use strict';
  var m = window.NoamGame.m;
  var PAL = window.NoamGame.palette;
  var W = 402;
  var RED = '#c62828', BLUE = '#2563a8', GREEN = '#24834b', ORANGE = '#b45309';

  function numText(x, y, text, size, colour, id) {
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + x + '" y="' + y
      + '" direction="ltr" font-family="Secular One, sans-serif" font-size="' + (size || 18)
      + '" text-anchor="middle" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function hebText(x, y, text, size, colour, anchor) {
    return '<text x="' + x + '" y="' + y + '" direction="rtl" font-family="Heebo, sans-serif" font-size="'
      + (size || 15) + '" font-weight="700" text-anchor="' + (anchor || 'middle') + '" fill="' + (colour || PAL.ink) + '">' + text + '</text>';
  }
  function fractionSvg(cx, y, top, bottom, label, colour) {
    return numText(cx, y, top, 19, colour || PAL.dark, 'fracTop')
      + '<line x1="' + (cx - 20) + '" y1="' + (y + 7) + '" x2="' + (cx + 20) + '" y2="' + (y + 7)
      + '" stroke="' + (colour || PAL.dark) + '" stroke-width="2.5" stroke-linecap="round"/>'
      + numText(cx, y + 31, bottom, 19, colour || PAL.dark, 'fracBottom')
      + (label ? hebText(cx + 74, y + 15, label, 16, colour || PAL.dark, 'middle') : '');
  }
  function pipFace(n, x, y, selected) {
    var fill = selected ? PAL.soft : '#fff';
    var stroke = selected ? PAL.main : PAL.line;
    return '<rect id="face' + n + '" x="' + x + '" y="42" width="46" height="68" rx="10" fill="' + fill
      + '" stroke="' + stroke + '" stroke-width="2"/> '
      + numText(x + 23, 84, String(n), 24, selected ? PAL.dark : PAL.ink, 'num' + n);
  }
  function choiceButtons(values, prefix, labelFn) {
    return '<div dir="ltr" style="display:flex;justify-content:center;gap:7px;flex-wrap:wrap;margin:4px auto;max-width:100%">'
      + values.map(function (v) {
        return '<button type="button" id="' + prefix + v + '" data-value="' + v
          + '" aria-pressed="false" aria-label="' + labelFn(v)
          + '" style="min-width:48px;min-height:48px;padding:8px 13px;border:2px solid ' + PAL.line
          + ';border-radius:12px;background:#fff;color:' + PAL.ink
          + ';font:700 16px Heebo,sans-serif;cursor:pointer">' + v + '</button>';
      }).join('') + '</div>';
  }
  function markButton(ctx, box, id, label, act) {
    var b = box.querySelector('#' + id);
    b.addEventListener('click', act);
    return b;
  }
  function tone(ctx, good) {
    ctx.sfx(good ? 'correct' : 'error');
    if (good) ctx.burst(12);
  }

  function sampleSpaceScene(ctx) {
    var selected = {};
    var done = false;
    var html = '<rect x="12" y="12" width="378" height="148" rx="20" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + hebText(201, 31, 'כל שש התוצאות האפשריות', 14, PAL.ink);
    for (var n = 1; n <= 6; n++) html += pipFace(n, 42 + (n - 1) * 53, 0, false);
    html += fractionSvg(167, 184, 0, 6, '', PAL.dark) + numText(224, 204, '=', 22, PAL.ink)
      + hebText(267, 202, 'חצי', 18, PAL.dark);
    ctx.draw(html);
    var controls = ctx.extra(choiceButtons([1, 2, 3, 4, 5, 6], 'pick', function (v) { return 'בחר או בטל את תוצאה ' + v; }));
    ctx.register('outcomes', controls);
    function update(acted) {
      var picked = Object.keys(selected).map(Number).sort(function (a, b) { return a - b; });
      picked.forEach(function (v) {
        var b = controls.querySelector('#pick' + v);
        b.setAttribute('aria-pressed', 'true');
        b.style.background = PAL.soft;
        b.style.borderColor = PAL.main;
        ctx.el('face' + v).setAttribute('fill', PAL.soft);
        ctx.el('face' + v).setAttribute('stroke', PAL.main);
        ctx.el('num' + v).setAttribute('fill', PAL.dark);
      });
      [1, 2, 3, 4, 5, 6].forEach(function (v) {
        if (selected[v]) return;
        var b = controls.querySelector('#pick' + v);
        b.setAttribute('aria-pressed', 'false');
        b.style.background = '#fff';
        b.style.borderColor = PAL.line;
        ctx.el('face' + v).setAttribute('fill', '#fff');
        ctx.el('face' + v).setAttribute('stroke', PAL.line);
        ctx.el('num' + v).setAttribute('fill', PAL.ink);
      });
      ctx.el('fracTop').textContent = String(picked.length);
      ctx.caption('מרחב המדגם: ' + m('6') + ' תוצאות. סומנו ' + m(String(picked.length)) + ' תוצאות לאירוע.');
      var odd = picked.filter(function (v) { return v % 2 !== 0; });
      var missing = [2, 4, 6].filter(function (v) { return !selected[v]; });
      if (odd.length === 0 && missing.length === 0) {
        ctx.note('נכון: מרחב המדגם כולל את כל ' + m('6') + ' הפאות. האירוע ״מספר זוגי״ הוא ' + m('2') + ', ' + m('4') + ' ו־' + m('6') + '. התוצאות המתאימות הן ' + m('3') + ' מתוך ' + m('6') + ', כלומר חצי.', 'good');
        if (acted && !done) { done = true; tone(ctx, true); ctx.solved(); }
      } else if (odd.length) {
        ctx.note('המספרים ' + odd.map(function (v) { return m(String(v)); }).join(', ') + ' אינם זוגיים. בטל אותם ובדוק שוב.');
      } else if (!picked.length) {
        ctx.note('כל שש הפאות הן מרחב המדגם. סמן רק את התוצאות שמתאימות לאירוע ״מספר זוגי״.');
      } else {
        ctx.note('כל מה שסימנת זוגי, אבל חסרות עוד ' + missing.map(function (v) { return m(String(v)); }).join(' ו־') + '. בדוק את כל שש הפאות.');
      }
    }
    [1, 2, 3, 4, 5, 6].forEach(function (v) {
      markButton(ctx, controls, 'pick' + v, 'תוצאה ' + v, function () {
        if (selected[v]) delete selected[v]; else selected[v] = true;
        update(true);
      });
    });
    update(false);
  }

  function treeScene(ctx) {
    var selected = {};
    var done = false;
    var leaves = ['HH', 'HT', 'TH', 'TT'];
    var line = function (x1, y1, x2, y2) {
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + PAL.line + '" stroke-width="3" stroke-linecap="round"/>';
    };
    var html = '<rect x="12" y="12" width="378" height="208" rx="20" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + hebText(201, 31, 'שתי הטלות של מטבע הוגן', 14, PAL.ink)
      + line(201, 52, 105, 91) + line(201, 52, 297, 91)
      + line(105, 110, 48, 155) + line(105, 110, 162, 155)
      + line(297, 110, 240, 155) + line(297, 110, 354, 155)
      + '<circle cx="201" cy="51" r="13" fill="' + PAL.soft + '" stroke="' + PAL.main + '" stroke-width="2"/>'
      + numText(201, 56, '•', 13, PAL.dark)
      + '<circle cx="105" cy="99" r="17" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + '<circle cx="297" cy="99" r="17" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
      + numText(105, 105, 'H', 16, PAL.ink) + numText(297, 105, 'T', 16, PAL.ink)
      + hebText(201, 215, 'H = עץ · T = פלי', 12, PAL.muted || PAL.ink);
    var lx = [48, 162, 240, 354];
    leaves.forEach(function (key, i) {
      html += '<rect id="leafBox' + key + '" x="' + (lx[i] - 31) + '" y="157" width="62" height="42" rx="10" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + numText(lx[i], 184, key, 18, PAL.ink, 'outcomeText' + key);
    });
    html += fractionSvg(169, 243, 0, 4, '', PAL.dark);
    ctx.draw(html);
    var controls = ctx.extra(choiceButtons(leaves, 'leaf', function (v) {
      return 'סמן תוצאה ' + v + ' בעץ ההטלות';
    }));
    ctx.register('leaves', controls);
    function paintSelection(key) {
      var on = !!selected[key];
      var button = controls.querySelector('#leaf' + key);
      button.setAttribute('aria-pressed', String(on));
      button.style.background = on ? PAL.soft : '#fff';
      button.style.borderColor = on ? PAL.main : PAL.line;
      ctx.el('leafBox' + key).setAttribute('fill', on ? PAL.soft : '#fff');
      ctx.el('leafBox' + key).setAttribute('stroke', on ? PAL.main : PAL.line);
      ctx.el('outcomeText' + key).setAttribute('fill', on ? PAL.dark : PAL.ink);
    }
    function update(acted) {
      leaves.forEach(paintSelection);
      var picked = leaves.filter(function (key) { return !!selected[key]; });
      ctx.el('fracTop').textContent = String(picked.length);
      ctx.caption('סומנו ' + m(String(picked.length)) + ' תוצאות מתוך ' + m('4') + '.');
      var missing = ['HH', 'HT', 'TH'].filter(function (key) { return !selected[key]; });
      if (picked.length === 3 && !selected.TT) {
        ctx.note('יפה. ״לפחות פעם אחת עץ״ כולל ' + m('HH') + ', ' + m('HT') + ' ו־' + m('TH') + ': ' + m('3') + ' תוצאות מתוך ' + m('4') + '.', 'good');
        if (acted && !done) { done = true; tone(ctx, true); ctx.solved(); }
      } else if (selected.TT) {
        ctx.note(m('TT') + ' הוא פלי בשתי ההטלות, ולכן אין בו עץ. הסר אותו; יש לסמן את כל התוצאות שיש בהן לפחות עץ אחד.');
      } else if (!picked.length) {
        ctx.note('בחר את התוצאות שבהן מופיע עץ לפחות פעם אחת. אפשר לסמן בעזרת הכפתורים או המקלדת.');
      } else {
        ctx.note('נכון שסימנת תוצאה מתאימה, אבל עדיין חסרות: ' + missing.join(', ') + '. בדוק את כל ארבעת הענפים.');
      }
    }
    leaves.forEach(function (key) {
      markButton(ctx, controls, 'leaf' + key, 'תוצאה ' + key, function () {
        if (selected[key]) delete selected[key]; else selected[key] = true;
        update(true);
      });
    });
    update(false);
  }

  function bagScene(ctx) {
    var redRemoved = false;
    var solved = false;
    function drawBag() {
      var html = '<rect x="30" y="12" width="342" height="146" rx="22" fill="#fff" stroke="' + PAL.line + '" stroke-width="2"/>'
        + hebText(201, 35, redRemoved ? 'אחרי הוצאה בלי החזרה' : 'לפני ההוצאה הראשונה', 14, PAL.ink);
      if (redRemoved) {
        html += '<circle cx="150" cy="93" r="28" fill="' + RED + '" stroke="#fff" stroke-width="3"/>'
          + hebText(150, 99, 'א', 20, '#fff')
          + '<circle cx="252" cy="93" r="28" fill="' + BLUE + '" stroke="#fff" stroke-width="3"/>'
          + hebText(252, 99, 'כ', 20, '#fff');
      } else {
        html += '<circle cx="120" cy="93" r="28" fill="' + RED + '" stroke="#fff" stroke-width="3"/>'
          + hebText(120, 99, 'א', 20, '#fff')
          + '<circle cx="201" cy="93" r="28" fill="' + RED + '" stroke="#fff" stroke-width="3"/>'
          + hebText(201, 99, 'א', 20, '#fff')
          + '<circle cx="282" cy="93" r="28" fill="' + BLUE + '" stroke="#fff" stroke-width="3"/>'
          + hebText(282, 99, 'כ', 20, '#fff');
      }
      ctx.draw(html);
    }
    drawBag();
    var controls = ctx.extra('<div style="display:flex;flex-direction:column;align-items:center;gap:8px">'
      + '<div id="firstP" style="font-weight:800;text-align:center">בהתחלה: ' + m('2') + ' אדומים מתוך ' + m('3') + ' כדורים</div>'
      + '<div id="secondPrompt" hidden style="font-weight:800;text-align:center">עכשיו: מה הסיכוי שהכדור הבא יהיה אדום?</div>'
      + '<div id="answers" hidden dir="ltr" style="display:flex;justify-content:center;gap:7px;flex-wrap:wrap">'
      + '<button type="button" id="ansHalf" aria-label="תשובה: אחד מתוך שניים" style="min-height:48px;padding:8px 13px;border:2px solid ' + PAL.line + ';border-radius:12px;background:#fff;font-weight:700">' + m('1') + ' מתוך ' + m('2') + '</button>'
      + '<button type="button" id="ansThird" aria-label="תשובה: אחד מתוך שלושה" style="min-height:48px;padding:8px 13px;border:2px solid ' + PAL.line + ';border-radius:12px;background:#fff;font-weight:700">' + m('1') + ' מתוך ' + m('3') + '</button>'
      + '<button type="button" id="ansTwoThirds" aria-label="תשובה: שניים מתוך שלושה" style="min-height:48px;padding:8px 13px;border:2px solid ' + PAL.line + ';border-radius:12px;background:#fff;font-weight:700">' + m('2') + ' מתוך ' + m('3') + '</button>'
      + '</div></div>');
    ctx.register('bagChoices', controls);
    ctx.button('הוצא כדור אדום בלי להחזיר', function (button) {
      if (redRemoved) return;
      redRemoved = true;
      button.disabled = true;
      button.textContent = 'האדום הוצא ולא הוחזר';
      drawBag();
      controls.querySelector('#firstP').textContent = 'לפני: ' + m('2') + ' מתוך ' + m('3') + ' · כעת נשארו אדום וכחול';
      controls.querySelector('#secondPrompt').hidden = false;
      controls.querySelector('#answers').hidden = false;
      ctx.caption('בלי החזרה: בשק נותרו ' + m('2') + ' כדורים.');
      ctx.note('בהתחלה הסיכוי לאדום היה ' + m('2') + ' מתוך ' + m('3') + '. הכדור האדום יצא ולא הוחזר, לכן עכשיו נשאר אדום אחד מתוך שני כדורים.');
    }, { id: 'drawRed', target: 'bagChoices' });
    function choose(id, good) {
      var buttons = ['ansHalf', 'ansThird', 'ansTwoThirds'];
      buttons.forEach(function (key) { controls.querySelector('#' + key).style.borderColor = PAL.line; });
      controls.querySelector('#' + id).style.borderColor = good ? PAL.good : RED;
      if (good) {
        ctx.note('נכון: אחרי שהוצאנו אדום בלי להחזיר, נשארו כדור אדום אחד וכדור כחול אחד. לכן הסיכוי לאדום בהוצאה השנייה הוא ' + m('1') + ' מתוך ' + m('2'), 'good');
        if (!solved) { solved = true; tone(ctx, true); ctx.solved(); }
      } else {
        ctx.sfx('error');
        ctx.note('לאחר שהאדום הראשון הוצא ולא הוחזר, נשארו שני כדורים בלבד — אחד אדום ואחד כחול. חשב מתוך שני הכדורים שנותרו.');
      }
    }
    controls.querySelector('#ansHalf').addEventListener('click', function () { if (redRemoved) choose('ansHalf', true); });
    controls.querySelector('#ansThird').addEventListener('click', function () { if (redRemoved) choose('ansThird', false); });
    controls.querySelector('#ansTwoThirds').addEventListener('click', function () { if (redRemoved) choose('ansTwoThirds', false); });
    ctx.caption('הוצאה ראשונה: ' + m('2') + ' אדומים מתוך ' + m('3') + ' כדורים.');
    ctx.note('הוציאו כדור אדום בלי להחזירו. עקוב אחרי מצב השק, ואז חשב שוב את הסיכוי לאדום.');
  }

  var steps = [
    {
      mode: 'intro', tA: 'הסתברות: מה הסיכוי?',
      sub: 'מתחילים מכל התוצאות האפשריות, מגדירים מאורע, ואז סופרים כמה תוצאות מתאימות.',
      tip: 'שלום! כשכל האפשרויות שוות סיכוי, אפשר לחשב הסתברות מתוך ספירה.',
      emoji: '🎡', eq: m('4') + ' צבעים שווי־סיכוי',
      art: '<svg viewBox="0 0 220 150" role="img" aria-label="ספינר הוגן בעל ארבעה חלקים שווים" style="width:210px;max-width:100%;height:auto"><path d="M110 75 L110 10 A65 65 0 0 1 175 75 Z" fill="#f59e0b" stroke="#fff" stroke-width="3"/><path d="M110 75 L175 75 A65 65 0 0 1 110 140 Z" fill="#536dfe" stroke="#fff" stroke-width="3"/><path d="M110 75 L110 140 A65 65 0 0 1 45 75 Z" fill="#36a269" stroke="#fff" stroke-width="3"/><path d="M110 75 L45 75 A65 65 0 0 1 110 10 Z" fill="#e75b58" stroke="#fff" stroke-width="3"/><circle cx="110" cy="75" r="7" fill="#fff" stroke="#1e1b4b" stroke-width="2"/><path d="M101 6 L119 6 L110 23 Z" fill="#1e1b4b"/></svg>',
      note: 'בכל צעד נבדוק שהמרחב שלם, שהתוצאות שוות סיכוי, ואם משהו הוחזר לניסוי.',
      cue: 'מוכנים לבנות מרחב מדגם?', btn: 'מתחילים ←'
    },
    {
      mode: 'scene', tA: 'מרחב מדגם ומאורע',
      sub: 'בקובייה הוגנת יש שש פאות. סמן את כל התוצאות שמתאימות למאורע ״מספר זוגי״. אפשר ללחוץ על כפתורים או להשתמש במקלדת.',
      tip: 'קודם רושמים את כל שש התוצאות האפשריות, ורק אז מסמנים את המאורע.',
      aspect: [W, 240], alt: 'שש תוצאות של קובייה הוגנת ומניית התוצאות הזוגיות בתוך שבר מצויר',
      cue: 'סמן את כל התוצאות הזוגיות מתוך שש הפאות', cueDone: 'שלוש מתוך שש, כלומר חצי. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'outcomes', text: 'סמן בדיוק את הפאות הזוגיות: שתיים, ארבע ושש.' }, setup: sampleSpaceScene
    },
    {
      mode: 'quiz', tA: 'הטלת מטבע הוגן', sub: 'למטבע שתי תוצאות שוות סיכוי: עץ או פלי. מה ההסתברות לקבל עץ בהטלה אחת?',
      tip: 'עץ הוא תוצאה מתאימה אחת מתוך כל התוצאות האפשריות.', btn: 'המשך ←',
      win: 'נכון. יש תוצאה אחת מתאימה מתוך שתיים שוות־סיכוי.', wrongSay: 'בדוק כמה תוצאות יש במרחב המדגם, וכמה מהן הן עץ.',
      opts: [
        { t: m('1') + ' מתוך ' + m('4'), f: 'ארבע תוצאות מתאימות היו נדרשות כדי לקבל את המספר הזה, אבל בהטלה אחת יש רק שתי תוצאות.' },
        { t: 'בטוח, כי המטבע חייב ליפול על צד כלשהו', f: 'בטוח הוא לקבל עץ או פלי. האירוע המבוקש הוא עץ בלבד, ולכן ההסתברות קטנה מ־' + m('1') + '.' },
        { t: m('1') + ' מתוך ' + m('2'), c: true, f: 'עץ הוא אחת משתי התוצאות השוות בסיכוי: ' + m('1') + ' מתוך ' + m('2') + ', כלומר חצי.' },
        { t: m('0'), f: 'עץ הוא תוצאה אפשרית במטבע. אירוע אפשרי אינו בעל הסתברות ' + m('0') + '.' }
      ],
      hints: ['כמה תוצאות אפשריות יש למטבע?', 'רק תוצאה אחת מתוך השתיים היא עץ.', 'ההסתברות היא אחת מתוך שתיים.']
    },
    {
      mode: 'scene', tA: 'עץ של שתי הטלות',
      sub: 'מטילים מטבע הוגן פעמיים. סמן את כל תוצאות העץ שבהן מופיע עץ לפחות פעם אחת: HH, HT, TH או TT. אפשר להשתמש בכפתורים או במקלדת.',
      tip: 'עץ התוצאות מפרט כל רצף אפשרי; סדר ההטלות חשוב.',
      aspect: [W, 284], alt: 'עץ תוצאות לשתי הטלות: HH, HT, TH ו־TT; אפשר לסמן את תוצאות המאורע',
      cue: 'סמן את כל התוצאות שבהן יש עץ לפחות פעם אחת', cueDone: 'שלוש מתוך ארבע תוצאות מתאימות. אפשר להמשיך ←', btn: 'המשך ←',
      nudge: { target: 'leaves', text: 'סרוק את ארבעת העלים: רק TT אינו מכיל עץ.' }, setup: treeScene
    },
    {
      mode: 'quiz', tA: 'המאורע המשלים', sub: 'אם הסתברות של מאורע היא שלוש מתוך שמונה, מה הסתברות המאורע המשלים?',
      tip: 'המאורע והמשלים שלו יחד מכסים את כל שמונה התוצאות.', btn: 'המשך ←',
      win: 'נכון. המאורע והמשלים משלימים יחד לשלם.', wrongSay: 'החסר את מספר התוצאות המתאימות מכל שמונה התוצאות.',
      opts: [
        { t: m('5') + ' מתוך ' + m('8'), c: true, f: 'מתוך שמונה תוצאות, שלוש במאורע ולכן חמש במשלים: ' + m('5') + ' מתוך ' + m('8') + '.' },
        { t: m('3') + ' מתוך ' + m('8'), f: 'זה המאורע המקורי. המשלים כולל את התוצאות שלא נכללו בו.' },
        { t: m('8') + ' מתוך ' + m('3'), f: 'המכנה צריך להיות מספר כל התוצאות במרחב המדגם: שמונה.' },
        { t: m('1') + ' מתוך ' + m('8'), f: 'המשלים אינו תוצאה אחת; נשארות חמש מתוך שמונה.' }
      ],
      hints: ['המאורע והמשלים שלו יחד הם כל התוצאות.', 'הפחת שלוש משמונה.', 'נשארות חמש תוצאות מתוך שמונה.']
    },
    {
      mode: 'scene', tA: 'בלי החזרה',
      sub: 'בשק שני כדורים אדומים וכדור כחול. הוצא אדום בלי להחזירו, עדכן את השק, ואז חשב את הסיכוי לאדום בהוצאה הבאה.',
      tip: 'כשלא מחזירים את הכדור, מספר הכדורים והיחס משתנים.',
      aspect: [W, 178], alt: 'שק ובו בתחילה שני כדורים אדומים וכחול אחד; לאחר הוצאת אדום נותרים אדום וכחול',
      cue: 'הוצא אדום בלי להחזירו, ואז חשב מחדש', cueDone: 'הסיכוי השתנה משניים מתוך שלושה לאחד מתוך שניים ←', btn: 'המשך ←',
      nudge: { target: 'bagChoices', text: 'תחילה הוצא אדום בלי להחזירו, ואז השווה את הכדורים שנותרו.' }, setup: bagScene
    },
    {
      mode: 'quiz', tA: 'עם החזרה', sub: 'בשק שלושה אדומים ושני כחולים. מוציאים כדור כחול, מחזירים אותו לשק ומערבבים. מה הסיכוי לכחול בכל הוצאה?',
      tip: 'בדגימה עם החזרה, מצב השק חוזר להיות כפי שהיה לפני ההוצאה.', btn: 'המשך ←',
      win: 'נכון. ההחזרה שומרת את אותו יחס לפני כל הוצאה.', wrongSay: 'אחרי שמחזירים ומערבבים, מנו שוב את כל הכדורים.',
      opts: [
        { t: m('1') + ' מתוך ' + m('2'), f: 'שני צבעים לא פירושם הסתברות שווה: יש שלושה אדומים ורק שני כחולים.' },
        { t: m('2') + ' מתוך ' + m('5'), c: true, f: 'בכל פעם יש שני כחולים מתוך חמישה כדורים, כי הכדור מוחזר לשק.' },
        { t: m('2') + ' מתוך ' + m('4'), f: 'המכנה כולל גם את שלושת הכדורים האדומים: חמישה בסך הכול.' },
        { t: m('1') + ' מתוך ' + m('5'), f: 'יש שני כדורים כחולים, ולכן שתי תוצאות מתאימות מתוך חמישה.' }
      ],
      hints: ['אחרי כל הוצאה מחזירים את הכדור.', 'כמה כדורים יש בשק אחרי הערבוב?', 'שני כחולים מתוך חמישה נשארים היחס בכל הוצאה.']
    },
    {
      mode: 'quiz', tA: 'תוצאה גדולה משש', sub: 'בקובייה הוגנת יש פאות שמספריהן אחת עד שש. מה ההסתברות לתוצאה גדולה משש?',
      tip: 'אירוע בלתי אפשרי אינו מכיל אף תוצאה מתוך מרחב המדגם.', btn: 'לסיכום ←',
      win: 'נכון. אין בקובייה פאה שמספרה גדול משש.', wrongSay: 'בדוק את מספרי הפאות. איזו מהן גדולה משש?',
      opts: [
        { t: m('1') + ' מתוך ' + m('6'), f: 'זה הסיכוי לפאה מסוימת אחת, אבל אין פאה גדולה משש.' },
        { t: m('6') + ' מתוך ' + m('6'), f: 'כל שש הפאות קטנות משבע, ולכן זו אינה תוצאה גדולה משש.' },
        { t: m('1') + ' מתוך ' + m('2'), f: 'חצי מהפאות אינן גדולות משש; למעשה אף פאה אינה גדולה משש.' },
        { t: m('0'), c: true, f: 'אפס פאות מתאימות מתוך שש. לכן ההסתברות לתוצאה גדולה משש היא אפס.' }
      ],
      hints: ['רשימת הפאות מסתיימת בשש.', 'אין תוצאה מתאימה לאירוע.', 'אפס תוצאות מתאימות פירושו הסתברות אפס.']
    },
    {
      mode: 'finish', tA: 'הסתברות: סופרים נכון', sub: 'בנית מרחב מדגם, הגדרת מאורע, בדקת משלים והבחנת בין החזרה לאי־החזרה.',
      tip: 'כל הכבוד! זכרו לספור את כל התוצאות השוות בסיכוי ולבדוק אם הניסוי השתנה.',
      cue: 'אפשר לפתור עוד אתגר או להתחיל מחדש', btn: 'שחקו שוב ↻', finalLead: 'הכלל המרכזי:',
      formula: 'הסתברות ' + m('=') + ' מספר התוצאות המתאימות ' + m('÷') + ' מספר כל התוצאות השוות בסיכוי'
    }
  ];

  window.NoamGame.boot({
    slug: 'probability-grade9',
    mascot: 'אליהו',
    steps: steps,
    skills: [
      { step: 2, name: 'תוצאה אחת מתוך המרחב', math: '1 ÷ 2' },
      { step: 4, name: 'מאורע משלים', math: '8 − 3 = 5' },
      { step: 6, name: 'דגימה בלי החזרה', math: '2 ÷ 3 → 1 ÷ 2' },
      { step: 7, name: 'אירוע בלתי אפשרי', math: 'P = 0' }
    ],
    bonus: {
      label: 'עוד תרגול: ניסוי הוגן', closeLabel: 'סגור את התרגול',
      hint: 'בכל סיבוב מופיע מרחב מדגם חדש. ספור את התוצאות המתאימות.',
      setup: function (box, ctx) {
        var total = 2, goodCount = 1, guess = 0, outcomes = [], favorable = [];
        box.innerHTML = '<div class="bTitle">מכונת מאורעות הוגנים</div>'
          + '<div class="bSub" data-question aria-live="polite"></div>'
          + '<div class="bChip" data-chip aria-live="polite"></div>'
          + '<div class="stepper" dir="ltr" style="align-self:center"><div class="unit" dir="ltr">'
          + '<b style="font-size:13px">מספר מתאימות</b>'
          + '<button type="button" data-step="-1" aria-label="הפחת תוצאה מתאימה">−</button>'
          + '<bdi class="var math" data-guess aria-live="polite" style="min-width:34px">0</bdi>'
          + '<button type="button" data-step="1" aria-label="הוסף תוצאה מתאימה">+</button>'
          + '</div></div>'
          + '<div class="bForms" data-forms hidden></div>'
          + '<div class="bOk" data-ok hidden aria-live="polite"></div>'
          + '<button type="button" class="bDice" data-check>בדוק</button>'
          + '<button type="button" class="bDice" data-roll>ניסוי הוגן חדש ↻</button>';
        var question = box.querySelector('[data-question]');
        var chip = box.querySelector('[data-chip]');
        var guessEl = box.querySelector('[data-guess]');
        var forms = box.querySelector('[data-forms]');
        var okEl = box.querySelector('[data-ok]');
        function sync() {
          guessEl.textContent = String(guess);
          chip.textContent = m(String(guess)) + ' מתוך ' + m(String(total));
        }
        function roll() {
          var coin = Math.random() < 0.5;
          outcomes = coin ? ['עץ', 'פלי'] : ['1', '2', '3', '4', '5', '6'];
          total = outcomes.length;
          var shuffled = outcomes.slice();
          for (var i = shuffled.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var temp = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = temp;
          }
          goodCount = 1 + Math.floor(Math.random() * total);
          favorable = shuffled.slice(0, goodCount);
          guess = 0;
          question.textContent = (coin ? 'מטבע הוגן' : 'קובייה הוגנת') + ' · המאורע: יצא '
            + favorable.map(function (v) { return coin ? v : m(v); }).join(' או ')
            + '. כמה תוצאות מתאימות יש במרחב המדגם?';
          forms.hidden = true;
          okEl.hidden = true;
          sync();
        }
        box.querySelectorAll('[data-step]').forEach(function (button) {
          button.addEventListener('click', function () {
            guess = Math.max(0, Math.min(total, guess + Number(button.getAttribute('data-step'))));
            ctx.sfx('click');
            sync();
            forms.hidden = true;
            okEl.hidden = true;
          });
        });
        box.querySelector('[data-check]').addEventListener('click', function () {
          var ok = guess === goodCount;
          okEl.hidden = false;
          var answerText = goodCount === 1 ? m('1') + ' תוצאה מתאימה.' : m(String(goodCount)) + ' תוצאות מתאימות.';
          okEl.textContent = ok
            ? 'נכון! המאורע כולל ' + answerText
            : 'בדוק שוב: ספור רק את התוצאות שמופיעות במאורע.';
          okEl.style.color = ok ? PAL.good : RED;
          forms.hidden = !ok;
          if (ok) forms.textContent = 'מספר מתאימות: ' + m(String(goodCount)) + ' · מספר כל התוצאות: ' + m(String(total));
          ctx.sfx(ok ? 'correct' : 'error');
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
