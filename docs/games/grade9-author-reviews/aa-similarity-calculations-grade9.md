# נושא 40 — דמיון זווית־זווית וחישובים

## זיהוי והיקף

המפרט הוא `aa-similarity-calculations-grade9`, עם כותרת הפתיחה **דמיון זווית־זווית עם אליהו**. דף הנחיתה שנמסר ברשומת הנושא הוא `/triangle-similarity-aa-grade-9`. התוכנית קובעת שזה המשחק הראשי היחיד לנושא 40. נקראו חוזה הכתיבה, הרשומה ב־`items.json`, תוכנית המשחקים, ה־registry, דוגמאות `power-rules` ו־`hypotenuse-median`, דוגמת הזרימה וה־API של המנוע. לא שונה registry, מנוע, תכנון או קובץ משותף. לא בוצעו פעולות Git, מיזוג או פרסום.

היקף הלמידה בפועל: משפט ז.ז; סדר התאמת קודקודים וצלעות; פרופורציה וחילוץ צלע או קטע חסר; יחס היקפים; יחס שטחים והשורש החיובי של היחס. אין בונוס המרחיב לנושא אחר. יש בדיוק תשעה שלבים וארבע מיומנויות בשאלות 2, 4, 6, 7.

## ההבדל מהמשחק הקרוב

המשחק הקרוב בתוכנית וב־registry הוא `zchuchit-hamagdelet`, המשחק הראשי לנושא 19. נבדק המפרט שלו, לא רק שמו: הוא מתחיל בהגדלה ממרכז קבוע, בונה זוויות כדי להשיג דמיון, וממלא משולש בעותקים כדי להמחיש את ריבוע היחס. השאלות בו עוסקות, בין השאר, בצלע הארוכה ביותר, בהשלמת זווית, בהכפלת שטח ביחס נתון ובמעבר מהיקף לצלע.

המשחק החדש אינו עותק עם שם אחר. הסצנה הראשונה היא מפת התאמה בין קודקודים במשולשים בכיוונים שונים, עם קווי התאמה ומשפט ז.ז בסדר אותיות נכון. השנייה היא חתך מקביל נע בתוך משולש בעל צלעות 12, 15, 18; התלמיד משווה חלק לצלע שלמה ומחלץ נעלם. השלישית מתחילה משטח מדוד, מציגה תחזית מקווקוות מול המשולש הנתון ומחלצת יחס והיקף — מהלך הפוך מהגדלה לפי יחס ידוע. שאלת הקטע החסר מבדילה בין צלע שלמה לשארית; שאלת הסיום עוברת משטחים לצלע הקטנה באמצעות שורש וחילוק. חישוב ההיקף בשאלה 6 משתמש בנתונים אחרים מהסצנה הקודמת, כדי לא לחזור על אותה תשובה מספרית.

## מיפוי סצנות ושאלות ובדיקת המתמטיקה

| שלב | מודל או משימה | קשר ישיר לנושא | תוצאה והנמקה שנבדקו |
|---|---|---|---|
| 1 — סצנה | שני משולשים וקווי התאמת קודקודים; ידית מחליפה סדרים | ז.ז וסדר התאמה, בלי להסתמך על ימין ושמאל | נתון A=E=35° ו־B=F=65°. בכל משולש הזווית השלישית 180°−35°−65°=80°. הסדר הוא ABC∼EFD; לכן AB↔EF, BC↔FD, CA↔DE. |
| 2 — שאלה | בחירת טענת דמיון בסדר מוצדק | מיומנות ז.ז וסדר קודקודים | האפשרות הנכונה ABC∼EFD. שלוש החלופות EDF, DEF, FED מחברות לפחות זוג של זוויות שונות. |
| 3 — סצנה | D על AB ו־E על AC; DE נשאר מקביל ל־BC | דמיון מתוך שרטוט פנימי, צלעות מתאימות ופרופורציה | AB=12, AC=15, BC=18. ארבע שישיות נותנות AD=8. הזווית A משותפת, ומקבילות נותנת זוויות מתאימות שוות: ADE∼ABC. מהשוויון בין 8 חלקי 12 ל־x חלקי 15 מתקבל 12x=120, לכן AE=10; גם DE=12. |
| 4 — שאלה | נעלם בשארית EC ולא בצלע AC | פרופורציה וחילוץ קטע חסר | D ו־E בתוך הצלעות בהתאמה ו־DE∥BC. AD=6, DB=3, AE=8, EC=x. לכן AB=9, AC=8+x, ו־6(8+x)=9·8. מכאן 48+6x=72, x=4. חלופה 12 היא AC כולה; 6 היא AD הנתונה; 2 הוא יחס AD ל־DB, לא אורך. |
| 5 — סצנה | תחזית של משולש דומה מול מתאר נתון, עם שטחים נתונים | חילוץ יחס משטחים ויחס היקפים | לקטן ניצבים 5 ו־12 ויתר 13; 5²+12²=13², שטחו 5·12 חלקי 2=30 והיקפו 30. נתונים שני זוגות זוויות שוות, ולכן ז.ז. שטח הגדול 67.5. היחס בריבוע 67.5 חלקי 30=2.25, היחס החיובי 1.5, והיקף הגדול 30·1.5=45. |
| 6 — שאלה | צלע מתאימה נתונה, ומהם מחשבים היקף | יחס הצלעות שווה ליחס ההיקפים | ABC∼EFD; AB=6, BC=8, CA=10, EF=9. AB מתאימה ל־EF ולכן k=9 חלקי 6=1.5. היקף הקטן 24; הגדול 36. צלעות הגדול 9,12,15 וסכומן 36. המסיחים: 24 משאיר את ההיקף הקטן; 48 משתמש בטעות ביחס 2; 54 מחשב 24·1.5² ומשתמש ביחס שטחים במקום יחס היקפים. |
| 7 — שאלה | שטחים 20 ו־45; מציאת הצלע הקטנה המתאימה לצלע 18 בגדול | יחס שטחים, שורש חיובי וכיוון מעבר | k²=45 חלקי 20=2.25; k=1.5 כי אורכים חיוביים. הצלע בקטן 18 חלקי 1.5=12. המסיחים 8,27,40.5 מתקבלים בהתאמה מ־18 חלקי 2.25, מ־18·1.5 ומ־18·2.25. |

תנאי המשפטים מפורשים: מדובר במשולשים לא מנוונים; שני זוגות של זוויות מתאימות שוות מספיקים לז.ז. בחתך המקביל D ו־E נמצאות בתוך הצלעות AB ו־AC ונתונה מקבילות, ולא מסיקים אותה מהמראה. יחס שטחים הוא ריבוע יחס הצלעות רק לאחר שהדמיון נתון או מוכח, והיחס חיובי. כיוון היחס מוגדר מהקטן לגדול; במעבר הפוך מחלקים. אין טענה שז.ז לבדו מבטיח חפיפה.

שרטוט הסצנה הראשונה מחושב בעזרת סינוסים עבור 35°,65°,80°, ולא לפי תוויות שרירותיות על צורה אחרת. שרטוט הסצנה השנייה מחושב ממשולש עם הצלעות הנתונות: היטל AB על BC הוא 6.75 יחידות, והגובה הוא שורש של 144−6.75². קנה המידה הוא 16 יחידות viewBox לכל ס״מ; A=(168,141.25492133612457), B=(60,300), C=(348,300). נבדקו מרחקי שלוש הצלעות. בסצנה השלישית היחס מציג שינוי משותף בבסיס ובגובה, ולא רק רוחב או כותרת.

## אינטראקציה ונגישות: מה הוכן

לכל אחת משלוש הידיות יש `tabindex="0"`, `role="slider"`, `aria-label`, תחום ערכים, `aria-valuenow` ו־`aria-valuetext` המתעדכנים עם המודל. רדיוס אזור הפגיעה הוא 40 יחידות viewBox. כפתורי מינוס ופלוס גלויים הם לפחות 44×44 CSS px לפי ההגדרות; כפתור הבדיקה לפחות 160×48. פוקוס הידיות מסומן בשינוי קו עבה, ופוקוס הכפתורים משתמש במסגרת נראית. קיימים כפתורים טבעיים המופעלים גם ב־Enter/Space.

בכל סצנה הוראות מפורשות לגרירה, לכפתורים, ל־Tab, לחיצים ולבדיקה ב־Enter/Space. חיצים ו־Home/End משנים את הידית. שינוי הערך לבדו אינו פותח המשך: דרושה בדיקה נכונה בכפתור או ב־Enter/Space. גרירה דרך `ctx.drag` משתמשת באותה פונקציית שינוי כמו הכפתורים והמקלדת. אין אנימציה או השהיה הקובעת פתיחת המשך; `ctx.solved()` נקרא באופן סינכרוני לאחר בדיקה נכונה בלבד. אין תלות בצבע: המצב והחישוב נכתבים גם בטקסט. שברי הפרופורציה מוצגים בקו אופקי; אין שבר בלוכסן. עברית נמצאת מחוץ ל־`m()`.

**זהו תיאור של המימוש ובדיקות היחידה, לא אישור נגישות בדפדפן.** טרם נבדקו תצוגת 390px בפועל, קריאות/חפיפת התוויות, פוקוס מעשי, קורא מסך, גרירת מגע, גודל מטרות לאחר רינדור, ניגודיות בכל ערכת נושא או מסלול בדפדפן ללא מצביע. תחומי הקואורדינטות נבדקים בבדיקת היחידה, אך אינם תחליף למדידת CSS אמיתית.

## בדיקות ותסריט הדפדפן להורה

בוצעו `node --check` למפרט ולזרימה, וכן הבודק הרשמי:

```text
node /Users/noamdoron/CU-Test/.work/g9-topic-complete-20261130/headless/astro-poc/scripts/check-game-specs.mjs aa-similarity-calculations-grade9
ok   aa-similarity-calculations-grade9.js
```

בדיקת היחידה להלן מריצה את המפרט ב־VM ואת הסצנות ב־linkedom עם `ctx` מדומה. היא בודקת תשעה שלבים; ארבע אפשרויות, תשובה יחידה ושני רמזים בכל שאלה; ערכי התשובות; נעילה ראשונית; אי־פתיחה אחרי בדיקה שגויה או אחרי הזזה בלבד; פתרון באמצעות כפתורים, Enter ו־Space; עדכון ARIA; גבולות Home/End; רדיוס 40 ומיקום נומינלי בתוך viewBox; שלושת callbacks של הגרירה; מניעת פתרון חוזר; זוויות הסצנה הראשונה, צלעות הסצנה השנייה וחישובים עצמאיים.

תסריט הדפדפן שנמסר משתמש בפעולות אמיתיות בלבד: סצנה 1 בחיצים ו־Space, סצנה 3 בכפתורי פלוס ו־Enter בכפתור הבדיקה, וסצנה 5 בחיצים ו־Enter. תשובות השאלות נקראות דינמית מתוך `opts.findIndex(o => o.c === true)`. יש assertions בכל שלב, נעילה/פתיחת המשך, טקסט משוב, ARIA, מידות מטרות מרונדרות, ניקוד 80/160/240/320 והגעה ל־finish עם 320 מתוך 320. קריאות ל־`window.__lesson` הן לקריאה בלבד; אין כתיבה למצב או שינוי DOM לצורך עקיפת משימה. **הזרימה לא הופעלה בדפדפן; ניקוד 320/320 בפועל עדיין דורש הרצת הורה.**

לא הופעלו שרת, דפדפן או MCP. נכתבו רק שלושת הקבצים המורשים.

## בדיקת יחידה לשחזור ללא דפדפן

הקוד נשמר בתוך הדוח כדי שאפשר יהיה לשחזר את הבדיקה בלי לכתוב קובץ רביעי. יש להריץ אותו מתוך ספריית `headless/astro-poc`, שבה זמינה תלות `linkedom` הקיימת. זה אינו תסריט דפדפן ואין בו הנחה ש־CSS, מגע או קורא מסך נבדקו.

<!-- UNIT_TEST_BEGIN -->
```js
const fs = require('fs'), vm = require('vm'), a = require('assert');
const { parseHTML } = require('linkedom');
let spec;
vm.runInNewContext(fs.readFileSync('src/games/specs/aa-similarity-calculations-grade9.js', 'utf8'), {
  window: { NoamGame: {
    m: t => { a(!/[\u0590-\u05ff]/.test(t)); return t; },
    palette: { ink: '#111', main: '#14b', soft: '#eef', line: '#bbe' },
    boot: s => { spec = s; }
  } }
});
a.equal(spec.steps.length, 9);
a.deepEqual(Array.from(spec.steps, s => s.mode), ['intro','scene','quiz','scene','quiz','scene','quiz','quiz','finish']);
a.deepEqual(Array.from(spec.skills, s => s.step), [2,4,6,7]);
for (const [i, answer] of [[2,'△ABC ∼ △EFD'],[4,'4'],[6,'36'],[7,'12']]) {
  const q = spec.steps[i];
  a.equal(q.opts.length, 4); a.equal(q.opts.filter(o => o.c).length, 1); a.equal(q.hints.length, 2);
  a(q.opts.find(o => o.c).t.startsWith(answer));
}
function scene(i) {
  const { document: d, window: w } = parseHTML('<svg id="s"></svg><div id="e"></div><div id="b"></div>');
  let ready = false, count = 0, note = '';
  const drag = {};
  const ctx = {
    draw: t => { d.getElementById('s').innerHTML = t; }, el: id => d.getElementById(id),
    extra: t => { const e = d.getElementById('e'); e.innerHTML = t; return e; },
    button: (t, fn, o) => { const b = d.createElement('button'); b.id = o.id; b.addEventListener('click', fn); d.getElementById('b').append(b); return b; },
    note: t => { note = t; }, caption: () => {}, register: () => {}, sfx: () => {}, say: () => {},
    solved: () => { ready = true; count++; }, drag: (e, h) => { drag[e.id] = h; }
  };
  spec.steps[i].setup(ctx);
  return { d, drag, ready: () => ready, count: () => count, note: () => note,
    click: id => d.getElementById(id).click(),
    key: (id, key) => { const e = new w.Event('keydown', { cancelable: true }); e.key = key; d.getElementById(id).dispatchEvent(e); a(e.defaultPrevented); }
  };
}
const rows = [[1,'aaOrderHandle','aaOrder',1,1],[3,'aaSectionHandle','aaSection',2,4],[5,'aaRatioHandle','aaRatio',2,1.5]];
for (const [i, id, prefix, moves, value] of rows) {
  for (const route of ['buttons','keys']) {
    const s = scene(i); a(!s.ready()); s.key(id, 'Enter'); a(!s.ready());
    for (let j = 0; j < moves; j++) { if (route === 'buttons') s.click(prefix + 'Plus'); else s.key(id, 'ArrowRight'); }
    a(!s.ready()); a.equal(Number(s.d.getElementById(id).getAttribute('aria-valuenow')), value);
    a(s.d.getElementById(id).getAttribute('aria-valuetext').length > 20);
    if (route === 'buttons') s.click(prefix + 'Check'); else s.key(id, ' ');
    a(s.ready()); a(s.note().length > 70); s.click(prefix + 'Check'); a.equal(s.count(), 1);
  }
  const limits = scene(i), h = limits.d.getElementById(id);
  a.equal(h.getAttribute('role'), 'slider'); a.equal(h.getAttribute('tabindex'), '0');
  a.equal(h.querySelector('circle').getAttribute('r'), '40');
  for (const key of ['End','Home','ArrowDown']) {
    limits.key(id, key); a(!limits.ready());
    const xy = h.getAttribute('transform').match(/translate\(([^ ]+) ([^)]+)\)/).slice(1).map(Number);
    a(xy[0] >= 40 && xy[0] <= 362 && xy[1] >= 40 && xy[1] <= spec.steps[i].aspect[1] - 40);
  }
  console.log('PASS scene', i, 'buttons, keyboard, locks, ARIA, bounds, single solve');
}
const d1 = scene(1); d1.drag.aaOrderHandle.move(201, 295); a(!d1.ready()); d1.click('aaOrderCheck'); a(d1.ready());
const ay = 300 - 16 * Math.sqrt(144 - 6.75 ** 2);
const d3 = scene(3); d3.drag.aaSectionHandle.move(168 + (60 - 168) * 4 / 6, ay + (300 - ay) * 4 / 6);
a(!d3.ready()); d3.click('aaSectionCheck'); a(d3.ready()); a.equal(d3.d.getElementById('sectionAE').textContent, 'AE = 10');
const d5 = scene(5); d5.drag.aaRatioHandle.move(70 + 262 / 1.5, 370); a(!d5.ready()); d5.click('aaRatioCheck'); a(d5.ready());
a.equal(d5.d.getElementById('measureBigP').textContent, 'P₂ = 45');
const pts = (s, id) => s.d.getElementById(id).getAttribute('points').split(' ').map(p => p.split(',').map(Number));
const dist = (x, y) => Math.hypot(x[0]-y[0], x[1]-y[1]);
const p = pts(scene(3), 'sectionBig');
a(Math.abs(dist(p[0],p[1])/16 - 12) < 1e-10); a(Math.abs(dist(p[0],p[2])/16 - 15) < 1e-10); a(Math.abs(dist(p[1],p[2])/16 - 18) < 1e-10);
for (const id of ['aaLeft','aaRight']) {
  const t = pts(scene(1), id);
  for (let i = 0; i < 3; i++) {
    const v = t[i], u = t[(i+1)%3], w = t[(i+2)%3];
    const dot = (u[0]-v[0])*(w[0]-v[0]) + (u[1]-v[1])*(w[1]-v[1]);
    const angle = Math.acos(dot/(dist(u,v)*dist(w,v))) * 180 / Math.PI;
    a(Math.abs(angle - [35,65,80][i]) < 1e-10);
  }
}
a.equal((9*8-6*8)/6, 4); a.equal((6+8+10)*9/6, 36); a.equal(24*1.5**2, 54);
a.equal(18/Math.sqrt(45/20), 12); a.equal(18/2.25, 8); a.equal(18*1.5, 27); a.equal(18*2.25, 40.5);
a.equal(Math.sqrt(67.5/30), 1.5); a.equal(5*12/2, 30); a.equal(5**2+12**2, 13**2);
console.log('PASS three drag callbacks, exact geometry, all quiz answers and distractor arithmetic; DOM unit tests only, no browser.');
```
<!-- UNIT_TEST_END -->
