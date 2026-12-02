# נושא 43 — פירוק מלא, משוואות ושברים

**slug:** `complete-factorization-equations-grade9`
**H1 מחייב:** פירוק מלא — משוואות ושברים עם אליהו
**דף נחיתה אמיתי:** `/complete-factoring-grade-9`
**מפרט:** `/Users/noamdoron/CU-Test/.work/g9-topic-complete-20261130/headless/astro-poc/src/games/specs/complete-factorization-equations-grade9.js`
**זרימה:** `/Users/noamdoron/CU-Test/.work/g9-topic-tools-20261130/flows/complete-factorization-equations-grade9.mjs`

נבנה משחק ראשי יחיד לנושא, ללא בונוס וללא שינוי registry. הקבצים לא היו קיימים בתחילת המשימה. נקראו חוזה הכתיבה, הרשומה המדויקת ב־items, התוכנית הראשית, ה־registry, דוגמאות הנגישות והגיאומטריה, דוגמת הזרימה ו־README ומימוש API הסצנות של המנוע. לא הופעלו דפדפן, שרת, Git, מיזוג או פרסום, ולא נערכו קבצים משותפים.

## מיפוי שלבים לתחום הנושא

| שלב | סוג ומודל | הכיסוי הייעודי |
|---|---|---|
| 0 | מבוא | מעבר מגורם משותף לפירוק נוסף ושימוש במכפלה; מספרים ממשיים הם התחום המתמטי |
| 1 | עץ פירוק עם שתי ידיות | `3x³ − 27x = 3x(x² − 9) = 3x(x − 3)(x + 3)`; כל מנת ביניים נשארת שקולה; רק גורם משותף גדול ביותר והפרש ריבועים נכון משלימים את העץ |
| 2 | שאלה עם ארבע אפשרויות | הבחנה בין פירוק שקול אך לא מלא לבין פירוק מלא של `4x³ − 36x` |
| 3 | ציר הצבה ושלושה ערכי גורמים | `2x³ − 8x = 2x(x − 2)(x + 2)`; איסוף שלושה פתרונות שונים, כולל אפס; אסור לאבד אותו בחלוקה ב־x |
| 4 | שאלה עם ארבע אפשרויות | קבוצת כל פתרונות `3x³ − 12x = 0` על ידי מכפלה אפס |
| 5 | מודל שבר עם שתי התאמות גורמים | מונה `2x³ − 8x`, מכנה `x² − 4`; תחום לפני פירוק, פירוק מלא בשני מהלכים במונה, צמצום כל גורם עם התאום במכנה ושמירת שני האיסורים |
| 6 | שאלה עם ארבע אפשרויות | מונה `6x³ − 54x`, מכנה `3x² − 27`; צמצום גורמים שנוצרו מפירוק מלא ושמירת תחום המקור |
| 7 | שאלה מסכמת עם ארבע אפשרויות | מונה `x³ − 25x`, מכנה `x² − 25`, השבר שווה לאפס; סינון אפסי המונה לפי המכנה המקורי |
| 8 | סיכום עם formula | סדרת פירוק, כלל מכפלה אפס במספרים ממשיים והדרישה שמכנה מקורי אינו אפס |

כל אחת מארבע השאלות מכילה משוב מלא לכל אפשרות ושני רמזים. ארבע המיומנויות קשורות בדיוק לשלבים 2, 4, 6, 7.

## חישוב עצמאי של תשובות ומסיחים

### סצנה 1 ושאלה 2

בעץ, בחירת הגורמים `1`, `3`, `x`, `3x` משאירה בהתאמה את המנות `3x³ − 27x`, `x³ − 9x`, `3x² − 27`, `x² − 9`. שלוש הראשונות שקולות למקור אבל משאירות גורם משותף בתוך הסוגריים. בזוג הגורמים המוצע מתקיים `(x − k)(x + k) = x² − k²`, ולכן מתוך הערכים 1 עד 5 רק `k = 3` מתאים לתשע. הענפים מסומנים כהצעת פירוק ולא כהוכחה לפני האישור.

בשאלה 2 התשובה הנכונה היא אפשרות אינדקס **1**: `4x(x − 3)(x + 3)`. פתיחה נותנת `4x³ − 36x`. אינדקס 0, `4x(x² − 9)`, שקול אך אינו מלא. אינדקס 2, `4x(x − 3)²`, נפתח ל־`4x³ − 24x² + 36x`. אינדקס 3 מאבד את x ונפתח ל־`4x² − 36`.

### סצנה 3 ושאלה 4

בסצנה מחשבים ישירות את הגורמים `2x`, `x − 2`, `x + 2` ואת מכפלתם. אפס של כל אחד נותן בהתאמה `0`, `2`, `−2`. ב־x=1 הערכים הם `2`, `−1`, `3` והמכפלה מינוס שש, ולכן בדיקה אינה פותחת המשך. בסיום x=2 מתקבלת המכפלה `4 · 0 · 4 = 0`. כדי להשלים יש לשמור שלושה ערכים שונים; שמירת ערך אחד פעמיים אינה מספיקה. פירוק מלא לשלושה גורמים ליניאריים מוכיח שאין פתרונות ממשיים נוספים, ולא רק דגימת הציר.

בשאלה 4 התשובה הנכונה היא אינדקס **2**, הקבוצה `{-2, 0, 2}`. המסיח `{-2, 2}` איבד את אפס; המסיח `{-4, 0, 4}` טועה בשורשי `x² = 4`; בהצבת ארבע המקור הוא `192 − 48 = 144` ולא אפס (ובהצבת מינוס ארבע מתקבל מינוס 144). המסיח שתיים בלבד מתעלם משני הגורמים האחרים. כלל מכפלה אפס נאמר במפורש עבור מספרים ממשיים: לפחות גורם אחד מתאפס, לא כולם יחד.

### סצנה 5 ושאלה 6

בסצנה תחום המקור הוא `x ≠ −2, x ≠ 2`, כי `x² − 4 = (x − 2)(x + 2)`. x=0 מותר, כי המכנה בו מינוס ארבע. המונה מתפרק `2x³ − 8x = 2x(x² − 4) = 2x(x − 2)(x + 2)`. צמצום הגורם הראשון משאיר מונה `2x(x + 2)` ומכנה `x + 2`; צמצום השני משאיר `2x` מעל `1`. פעולת הצמצום מותנית בתחום מאושר ובפירוק, ולא מוחקת את האיסורים.

בשאלה 6 אינדקס **0** נכון: `2x`, בתנאים `x ≠ ±3`. המונה הוא `6x(x − 3)(x + 3)` והמכנה `3(x − 3)(x + 3)`. המסיח לכל מספר ממשי איבד את התחום. המסיח `x ≠ 0` אוסר ערך מותר ושוכח את שני האיסורים: המכנה באפס מינוס 27. המסיח שתיים איבד את x: בהצבת שתיים המונה מינוס 60 והמכנה מינוס 15, ולכן המנה ארבע ולא שתיים.

### שאלה 7

התשובה הנכונה היא אינדקס **3**, אפס בלבד. המונה מתפרק ל־`x(x − 5)(x + 5)` והמכנה ל־`(x − 5)(x + 5)`, ולכן התחום אוסר מינוס חמש וחמש. אפסי המונה הם מינוס חמש, אפס וחמש, אבל רק אפס נשאר בתחום; במקור הוא נותן מונה אפס ומכנה מינוס 25. המסיח עם כל שלושת האפסים לא סינן ערכים אסורים; המסיח מינוס חמש וחמש בחר רק איסורים; המסיח אין פתרון מתעלם מבדיקת אפס המותרת. זו שאלת חיבור קצרה בין פירוק, אפס ושבר, לא שיעור נפרד בפתרון משוואות רציונליות כלליות.

## הבדל מהמשחקים הקרובים

המשחק הקרוב ביותר הוא `sadnat-hagormim`: הוא מתחיל בגורם מספרי של טרינום, בונה מלבן ל־`x² + 5x + 6` ובהמשך פותר משוואה רציונלית השווה לארבע. כאן אין מודל מלבן, אין אותו טרינום ואין שחזור אותה משוואה. התוכן בנוי סביב ביטויים ממעלה שלישית, חובה להשלים **סדרת פירוק**, איסוף כל אפסי שלושה גורמים והתאמה עצמאית של שני גורמי שבר.

`algebraic-fractions-grade9` ממוקד במותר ואסור לצמצום ובעיקר בסצנות בחירה. המשחק החדש אינו משחק צמצום בלבד: שתי סצנות ושלוש שאלות עוסקות בסדרת פירוק ובמכפלה אפס; סצנת השבר דורשת פירוק דו־שלבי של המונה ושתי פעולות התאמה, ולא בחירת כרטיס הסבר. לפי התוכנית, הנושאים 41 ו־42 נשארים במשחקים הנפרדים שלהם; כאן הנוסחה היא שלב שני במסלול ולא תרגול זיהוי נוסחאות בפני עצמו.

## אינטראקציה ונגישות שיושמו בקוד

לכל אחת מחמש הידיות יש `tabindex="0"`, תפקיד slider אמיתי עם `ctx.drag`, ערכי ARIA ותיאור ערך המתעדכנים בעת שינוי. הידיות בעץ ועל הציר כוללות מעגל פגיעה ברדיוס 40 יחידות; גורמי השבר כוללים מעגל רדיוס 40 ומלבן 124×56. ה־SVG מקבל בסצנה תפקיד group כדי שלא להסתיר את הילדים האינטראקטיביים תחת תפקיד img של המנוע. יש פוקוס נראה לידיות ולכפתורים, כפתורים גלויים בגובה 48 פיקסלים לפחות ורוחב 44 לפחות, ושמות ARIA בעברית. אין צורך להמתין לאנימציה כדי לפתוח המשך.

בעץ: כפתורי שינוי, חיצים, Home/End, Enter/Space לבדיקה או גרירה ושחרור. בציר: שינוי בכפתורים או חיצים, שמירה ב־Enter/Space או שחרור גרירה. בשבר: סימון תחום בכפתורי toggle, אישור ופירוק בכפתורים, ואז התאמה בגרירה אנכית, בכפתור או בחיצים עם Enter/Space. הכפתורים הם HTML טבעי ולכן Tab ו־Enter/Space מפעילים אותם. ההוראות בכל סצנה מתארות את כל שלוש הדרכים. נוסחאות בטקסט מעורב מבודדות ב־m; מחרוזות עבריות מחוץ ל־m; השברים מצוירים בקו אופקי או מתוארים במילים.

**זו סקירת מימוש, לא אישור נגישות בדפדפן.** טרם נבדקו קורא מסך, מיקוד אמיתי, גודל בפועל בטלפון, גלישה, גרירת עכבר או מגע ותצוגת RTL. אין טענה שנגישות עברה אימות דפדפן.

## תוצאות ומגבלות אימות

- `node --check` למפרט: עבר.
- `node --check` לזרימה: עבר.
- `node scripts/check-game-specs.mjs complete-factorization-equations-grade9`: עבר, `ok complete-factorization-equations-grade9.js`.
- גודל מפרט לאחר תיקוני ARIA: **34,411 בתים**, מתחת לתקרת 35,000.
- בדיקת Node הניתנת לשחזור להלן: **עברה**. התקבלו `MATH PASS` ו־`SCENE UNIT PASS`: הזהויות, פתיחת המסיחים וחישובי המשוב נבדקו על 49 הצבות רציונליות; קוד שלוש הסצנות הופעל עם DOM מדומה ונבדקו מסלולי כפתורים ומקלדת, callbacks של גרירה, מניעת מעבר מעבודה שגויה או חלקית ושמירת כל פתרונות המכפלה והתחום. אלה אינן בדיקות גרירה או נגישות בדפדפן.
- הזרימה נמסרה אך **לא הופעלה בדפדפן**. היא קוראת את `window.__lesson` בלבד, מפעילה כפתורים ומקלדת, שואבת את תשובת כל quiz דינמית מ־`opts.findIndex(o => o.c === true)`, בודקת שער המשך בכל סצנה, ומחייבת finish עם דוח ותצוגה של **320 מתוך 320**. היא כוללת גם assertions לגודל מטרות ולגלישה כדי שההורה יאמת אותם בפועל.
- לא נבדקו build, payload, registry, מסלול חי או פרסום. אין שינוי ברישום המשחק או בדף הנחיתה.

## נספח: בדיקת Node ללא דפדפן

הקוד הבא נשמר בדוח בלבד כדי לא לכתוב קובץ רביעי. הוא מפעיל את מפרט המשחק עם ctx מדומה באמצעות linkedom הזמין בפרויקט. הוא אינו מפעיל את זרימת הדפדפן, אינו משנה מצב של משחק חי ואינו הוכחת תצוגה או נגישות. בדיקת הזהויות משתמשת בשוויון מספרי עם סבילות כדי להתייחס ל־0 ול־‎−0 של JavaScript כאותו מספר.

```javascript
const a = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');
const eq = (x, y) => a(Math.abs(x - y) < 1e-10);
let spec;
const specPath = '/Users/noamdoron/CU-Test/.work/g9-topic-complete-20261130/headless/astro-poc/src/games/specs/complete-factorization-equations-grade9.js';
vm.runInNewContext(fs.readFileSync(specPath, 'utf8'), { window: { NoamGame: {
  m(t) { a(!/[\u0590-\u05ff]/.test(t)); return '\u2066' + t + '\u2069'; },
  palette: { ink: '#123', main: '#456', line: '#789', soft: '#def' }, boot(s) { spec = s; }
} } });
a.deepEqual(Array.from(spec.steps, s => s.mode), ['intro','scene','quiz','scene','quiz','scene','quiz','quiz','finish']);
[2,4,6,7].forEach((i,k) => { a.equal(spec.steps[i].opts.length,4); a.equal(spec.steps[i].opts.filter(o=>o.c).length,1); a.equal(spec.steps[i].hints.length,2); a.equal(spec.steps[i].opts.findIndex(o=>o.c),[1,2,0,3][k]); });
for (let j = -24; j <= 24; j++) {
  const x = j / 4;
  eq(3*x**3-27*x,3*x*(x-3)*(x+3)); eq(4*x**3-36*x,4*x*(x-3)*(x+3));
  eq(4*x*(x-3)**2,4*x**3-24*x**2+36*x); eq(4*(x-3)*(x+3),4*x**2-36);
  eq(2*x**3-8*x,2*x*(x-2)*(x+2)); eq(3*x**3-12*x,3*x*(x-2)*(x+2));
  eq(6*x**3-54*x,6*x*(x-3)*(x+3)); eq(3*x**2-27,3*(x-3)*(x+3));
  if (x!==3 && x!==-3) eq((6*x**3-54*x)/(3*x**2-27),2*x);
  if (x!==2 && x!==-2) eq((2*x**3-8*x)/(x**2-4),2*x);
  eq(x**3-25*x,x*(x-5)*(x+5)); if (x!==5 && x!==-5) eq((x**3-25*x)/(x**2-25),x);
}
eq(3*4**3-12*4,144); eq(6*2**3-54*2,-60); eq(3*2**2-27,-15); eq(3*0**2-27,-27); eq(0**2-25,-25);
console.log('MATH PASS: 49 rational samples, identities, distractor expansions, domain values, feedback arithmetic and quiz keys.');
function make(index) {
  const {document,window} = parseHTML('<html><body><svg id="sceneSvg"></svg><div id="sceneRow"></div><div id="sceneExtra"></div></body></html>');
  const svg=document.getElementById('sceneSvg'), row=document.getElementById('sceneRow'), extra=document.getElementById('sceneExtra');
  const drags={}; let ready=false, calls=0;
  const ctx={svg, draw(h){svg.innerHTML=h;}, el(id){return document.getElementById(id);}, extra(h){extra.innerHTML=h;return extra;}, button(label,fn,opts){const b=document.createElement('button');b.textContent=label;b.id=opts.id;b.addEventListener('click',()=>{if(!b.disabled)fn(b);});row.append(b);return b;}, register(){}, drag(el,handlers){drags[el.id]=handlers;}, caption(){}, note(){}, solved(){ready=true;calls++;}, say(){}, sfx(){}};
  spec.steps[index].setup(ctx);
  const get=id=>document.getElementById(id), click=id=>get(id).click();
  const key=(id,key)=>{const e=new window.Event('keydown',{bubbles:true,cancelable:true});Object.defineProperty(e,'key',{value:key});get(id).dispatchEvent(e);};
  return {get,click,key,drags,ready:()=>ready,calls:()=>calls};
}
let t=make(1); a(!t.ready()); t.click('cf-tree-check'); a(!t.ready()); t.key('cf-common-handle','End'); a.equal(t.get('cf-quotient').textContent,'x² − 9'); t.click('cf-tree-check'); a(!t.ready()); t.key('cf-square-handle','ArrowRight'); t.key('cf-square-handle','ArrowRight'); t.key('cf-square-handle',' '); a(t.ready()); a.equal(t.calls(),1);
t=make(1); t.drags['cf-common-handle'].move(337,290); t.drags['cf-common-handle'].end(); a(!t.ready()); t.drags['cf-square-handle'].move(201,382); t.drags['cf-square-handle'].end(); a(t.ready());
let z=make(3); z.click('cf-root-check'); a(!z.ready()); z.key('cf-root-handle','ArrowLeft'); z.key('cf-root-handle','Enter'); a(!z.ready()); a.equal(z.get('cf-root-badge-1').textContent,'x = 0'); z.key('cf-root-handle','Enter'); a(!z.ready()); for(let i=0;i<2;i++)z.key('cf-root-handle','ArrowLeft'); z.key('cf-root-handle',' '); a(!z.ready()); for(let i=0;i<4;i++)z.key('cf-root-handle','ArrowRight'); z.key('cf-root-handle','Enter'); a(z.ready()); a.equal(z.get('cf-product').textContent,'4 · 0 · 4 = 0'); a.equal(z.calls(),1);
z=make(3); for(const x of [125,201,277]) { z.drags['cf-root-handle'].move(x,265); z.drags['cf-root-handle'].end(); } a(z.ready());
function domain(f) { f.click('cf-domain-0'); f.click('cf-domain-1'); f.click('cf-domain-confirm'); a(!f.ready()); f.click('cf-fraction-factor'); }
let f=make(5); a(f.get('cf-match-0').disabled); f.click('cf-domain-2'); f.click('cf-domain-confirm'); a(!f.ready()); a(f.get('cf-fraction-factor').disabled); f.click('cf-domain-2'); domain(f); a.equal(f.get('cf-result-top').textContent,'2x(x − 2)(x + 2)'); f.key('cf-cancel-handle-0','ArrowDown'); f.key('cf-cancel-handle-0','Enter'); a(!f.ready()); a.equal(f.get('cf-result-top').textContent,'2x(x + 2)'); f.click('cf-match-1'); a(f.ready()); a.equal(f.get('cf-result-top').textContent,'2x'); a.equal(f.get('cf-result-bottom').textContent,'1'); a(f.get('cf-domain-label').textContent.includes('מינוס שתיים')); a.equal(f.calls(),1);
f=make(5); domain(f); for(let i=0;i<2;i++) { f.drags['cf-cancel-handle-'+i].move(i?302:154,177); f.drags['cf-cancel-handle-'+i].end(); } a(f.ready());
console.log('SCENE UNIT PASS: keyboard/button and drag-callback paths; wrong/incomplete work stays locked; three scenes solve exactly once. No browser used.');
```
