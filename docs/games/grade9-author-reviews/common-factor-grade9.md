# גורם משותף — נושא 41

## זהות ותחום

- slug: `common-factor-grade9`
- כותרת H1 המדויקת: **גורם משותף — מוציאים עם אליהו**.
- דף הנחיתה האמיתי: `/common-factor-grade-9`.
- תחום: הוצאת גורם משותף מספרי ואלגברי, שימור כל איבר ובדיקת פתיחה בחוק הפילוג. אין טרינום, נוסחאות פירוק, פירוק מלא, משוואות או צמצום שברים.
- אין שינוי registry, מנוע, קבצים משותפים, Git או פרסום. שלושת הקבצים המורשים לא היו קיימים בתחילת העבודה.

## מה שונה מהמשחק הקרוב

המשחק הקרוב ברישום הוא `sadnat-hagormim`, המוגדר בכיסוי חלקי לנושא 41. הוא עובר מהוצאת 2 מהביטוי `2x² + 10x + 12` לטרינום, להפרש ריבועים ולמשוואה רציונלית. המשחק החדש נשאר כולו בתחום הוצאת גורם משותף: כל שלוש הסצנות וארבע השאלות עוסקות במחלקי מקדמים, במינימום חזקות אות, בשמירת סימנים ואיברים ובבדיקת פילוג. לא מועתקים הביטויים או התרחישים מהמשחק הקרוב, ואין שינוי שם של משחק קיים.

המודלים כאן הם שני פסי ספירה בעלי חלוקה משותפת, מטריצת שלוש מכפלות עם סימון גורמי האות המוצאים, ומפת הסתעפות של גורם שלילי לשלושה ענפי כפל. אלה אינם שלושה מסכי בחירה בין שני כרטיסים. סצנת הפסים אינה טענה גיאומטרית: הפסים מונים יחידות x ויחידות 1 ולא צלעות או שטחים.

## מיפוי השלבים ומתמטיקה

| שלב | תפקיד | קשר ייעודי לנושא וחישוב |
|---|---|---|
| 0 | פתיחה | זהות יסוד: `18x + 30 = 6(3x + 5)`; הצגה מפורשת של תחום התרגול. |
| 1 | סצנה: שני פסים | המקדמים 18 ו־30 נחלקים ל־1, 2, 3 או 6 קבוצות. בכל בחירה נשמרת הזהות `g(18 ÷ g · x + 30 ÷ g)`. כל האפשרויות הן מחלקים של שני המקדמים. המחלק המשותף הגדול ביותר הוא 6; בכל קבוצה נשאר `3x + 5`. חובה לבצע בדיקת פתיחה של שני האיברים לפני המשך. |
| 2 | שאלה: מספרי | `24t + 36 = 12(2t + 3)`. המחלק המשותף הגדול ביותר הוא 12. בוחנים גם פירוק שקול אך עם גורם קטן מדי. |
| 3 | סצנה: חיתוך גורמי אות | `12x³y² − 18x²y³ + 6x²y² = 6x²y²(2x − 3y + 1)`. המחלק המשותף הגדול ביותר של 12, 18 ו־6 הוא 6. המינימום של חזקות x ושל חזקות y הוא 2. המודל מסמן בכל שורה את גורמי האות שהוצאו, ומציג את האיברים שנותרו. חזקה 3 נדחית כי היא חסרה לפחות בשורה אחת. הסימן השלילי נשאר באיבר האמצעי; האיבר האחרון משאיר 1. |
| 4 | שאלה: אלגברי | `20a³b² − 30a²b⁴ = 10a²b²(2a − 3b²)`. מחלק המקדמים 10; חזקות מינימום 2 ו־2. |
| 5 | סצנה: הסתעפות עם גורם שלילי | מתקנים את האיבר האחרון במכפלה `−4x(2x² − 3x + k)`. נדרש `k = 1` כדי לקבל `−4x`. לאחר התיקון חייבים לפתוח שלושה ענפים: `−4x · 2x² = −8x³`; `−4x · (−3x) = 12x²`; `−4x · 1 = −4x`. אין המשך לאחר תיקון בלבד או לאחר בדיקת שני ענפים. |
| 6 | שאלה: סימנים | `−15z² + 10z − 5 = −5(3z² − 2z + 1)`. חילוק כל מקדם במינוס חמש נותן 3, מינוס 2 ואחת. |
| 7 | שאלה: שימור כל איבר | `8p²q + 12pq² + 4pq = 4pq(2p + 3q + 1)`. המחלק 4, וכל איבר כולל p ו־q לפחות פעם אחת. השארת 1 מונעת השמטת האיבר האחרון. |
| 8 | סיום | הכלל `GA + GB + GC = G(A + B + C)` והזהות מסצנה 3. ארבע מיומנויות, בשלבים 2, 4, 6 ו־7; ציון מרבי 320. |

### תנאים לדיוק האלגברי

"הגורם המונומי החיובי הגדול ביותר" מתייחס למחלק חיובי של המקדמים ולחזקות אות שלמות שאינן שליליות. אין פירושו שערך המונום חיובי עבור כל הצבה של האותיות. בוחרים את מינימום החזקות של כל אות. הזהויות הפולינומיות תקפות לכל ערכי האותיות הממשיים, כולל אפס; אין משוואה שחולקה באות ואין תנאי תחום מלאכותי. הגורם השלילי בסצנה 5 ובשאלה 6 הוא בחירה מפורשת, לא טענה שהוא גורם חיובי גדול ביותר.

## חישוב כל התשובות והמסיחים

### שלב 2 — נכון: אפשרות 2, בספירה מאפס

- `6(4t + 6)` נפתח ל־`24t + 36`: זהות נכונה, אך הגורם אינו הגדול ביותר כי 4 ו־6 עדיין חולקים 2.
- `12(2t + 36)` נפתח ל־`24t + 432`: האיבר הקבוע לא חולק ב־12.
- **`12(2t + 3)`** נפתח ל־`24t + 36`: נכון ומוציא את המחלק הגדול ביותר; 2 ו־3 זרים.
- `12(2t + 2)` נפתח ל־`24t + 24`: האיבר הקבוע שגוי.

### שלב 4 — נכון: אפשרות 0

- **`10a²b²(2a − 3b²)`** נפתח ל־`20a³b² − 30a²b⁴`: שתי המכפלות משחזרות את המקור.
- `10ab²(2a² − 3ab²)` נפתח לאותו מקור, אך נשאר a משותף בתוך הסוגריים, ולכן אינו מוציא את הגורם הגדול ביותר.
- `10a²b²(2a − 3b)` נפתח ל־`20a³b² − 30a²b³`: החזקה באיבר השני קטנה מדי.
- `10a²b³(2a − 3b)` נפתח ל־`20a³b³ − 30a²b⁴`: הגורם b בחזקת שלוש אינו משותף לאיבר הראשון; החזקה הראשונה גדולה מדי.

### שלב 6 — נכון: אפשרות 1

- `−5(3z² + 2z + 1)` נפתח ל־`−15z² − 10z − 5`: סימן האיבר האמצעי שגוי.
- **`−5(3z² − 2z + 1)`** נפתח ל־`−15z² + 10z − 5`: שלילי כפול שלילי מחזיר את האיבר האמצעי החיובי.
- `−5(3z² − 2z)` נפתח ל־`−15z² + 10z`: האיבר הקבוע נעלם.
- `5(3z² − 2z + 1)` נפתח ל־`15z² − 10z + 5`: כל הסימנים הפוכים והגורם בחוץ אינו זה שהתבקש.

### שלב 7 — נכון: אפשרות 3

- `4pq(2p + 3q)` נפתח ל־`8p²q + 12pq²`: האיבר `4pq` חסר.
- `4p(2pq + 3q² + q)` נפתח למקור, אך q נשאר גורם משותף בפנים.
- `4pq(2p + 3q + 4pq)` נפתח ל־`8p²q + 12pq² + 16p²q²`: האיבר האחרון הוכפל שוב בגורם.
- **`4pq(2p + 3q + 1)`** נפתח למקור בשלושת איבריו. אין גורם מספרי גדול מ־1 או אות משותפת לכל שלושת האיברים בסוגריים.

לכל שאלה ארבע תשובות, אחת נכונה לפי כל הדרישות בשאלה, משוב לכל אפשרות, שתי הדרגות רמז, win ו־wrongSay. פירוקים שקולים שאינם מוציאים את הגורם הגדול ביותר מסומנים ככאלה במשוב, ולא נטען שהם אינם שקולים.

## נגישות שתוכננה בקוד — לא אישור בדפדפן

כל חמש הידיות הן draggable באמצעות `ctx.drag`, בעלות `tabindex="0"`, תפקיד slider, ערכי ARIA המתעדכנים ותיאור מילולי. כל ידית תומכת בחיצים בשני הצירים, Home ו־End, וב־Enter וברווח לבדיקה. כפתורי פלוס ומינוס גלויים משנים את אותם ערכים; כפתורי פעולה הם HTML רגיל התומך ב־Enter וברווח באופן טבעי. אזורי הפגיעה של ידיות SVG הם מעגלים ברדיוס 40 יחידות viewBox. כפתורי הצעד הם לפחות 44×44 פיקסלי CSS וכפתורי הפעולה בגובה 48 לפחות; פוקוס נראה קיים ב־SVG ובסגנונות המנוע לכפתורים. הודעת המשוב מוגדרת כ־status חי, והוראות כל סצנה מזכירות גרירה, כפתורים ומקלדת.

אין tween, טיימר או אנימציה שפותחים המשך. בדיקת המתמטיקה פותחת אותו מיד. סצנת הענפים אינה נפתחת לפני שכל שלוש המכפלות נבדקו. מיקום ידיות ושינוי מודל מתבצעים בעדכון attributes; מבנה הידית אינו מוחלף בזמן גרירה.

**טרם נבדק:** פוקוס ו־Tab בדפדפן אמיתי, קורא מסך, גרירת עכבר ומגע, נראות/מידות מטרות בפועל בטלפון 390px, חיתוך טקסט, הפחתת תנועה, וצילומי מסך. לא הופעל דפדפן או שרת MCP. בדיקה סינתטית אינה מוכיחה נגישות חזותית או התנהגות דפדפן.

## תוצאות אימות

- `node --check` למפרט: עבר.
- `node --check` לזרימה: עבר.
- `node scripts/check-game-specs.mjs common-factor-grade9`: עבר, `ok common-factor-grade9.js`.
- גודל המפרט: **33,014 בתים**, מתחת לתקרת 35,000.
- מבדק סינתטי של סצנות ושל מבנה: עבר בשלבים 1, 3 ו־5. נבדקו קלטי כפתורים ואירועי מקלדת סינתטיים, דחיית גורם קטן מדי/חזקה גדולה מדי/אפס במקום אחת, נעילה עד בדיקה, עדכון ARIA, והשלמה לאחר שלושת הענפים. נבדק גם סדר תשעת השלבים. זו אינה בדיקת דפדפן.
- פתיחה סמלית ב־SymPy של כל 16 האפשרויות: עברה. נבדקו כל הפיתוחים לעיל, לרבות המסיחים השקולים שאינם מוציאים את הגורם הגדול ביותר, ומחלקי המקדמים בשאלות 2, 4 ו־7.
- זרימת הדפדפן נמסרה בלבד, לא הורצה. היא מפעילה כפתורים ומקלדת, קוראת בלבד את `window.__lesson`, לוקחת תשובות אמת דינמית מ־`opts.findIndex(item => item.c === true)`, דורשת נעילה/פתיחה בכל סצנה ומבקשת 320 מתוך 320 בסיום. אין mutation של המצב או ה־DOM כדי לעבור שלב. `page.focus` משמש רק למיקוד חוקי לפני מקלדת.

## מבדק סינתטי שמור — ללא דפדפן

המבדק משתמש ב־linkedom הקיים בריפו וב־stub של API המנוע. האירועים סינתטיים, ואין בדיקת רינדור או בדיקת דפדפן. אין כתיבה לקובץ נוסף.

```javascript
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');
let spec;
vm.runInNewContext(fs.readFileSync('src/games/specs/common-factor-grade9.js', 'utf8'), {
  window: { NoamGame: { m: t => t, palette: { ink: '#123', main: '#234', dark: '#345', soft: '#eee', line: '#ccc' }, boot: s => spec = s } }
});
assert.deepEqual(Array.from(spec.steps, s => s.mode), ['intro', 'scene', 'quiz', 'scene', 'quiz', 'scene', 'quiz', 'quiz', 'finish']);
for (const index of [1, 3, 5]) {
  const { document, window } = parseHTML('<html><body><svg id="sceneSvg"></svg><div id="sceneExtra"></div><div id="sceneRow"></div><div id="sceneNote"></div></body></html>');
  let ready = false, caption = '', drags = {};
  const el = id => document.getElementById(id);
  const ctx = {
    draw: s => el('sceneSvg').innerHTML = s, el,
    extra: s => { el('sceneExtra').innerHTML = s; return el('sceneExtra'); },
    button: (label, callback, opts) => { const b = document.createElement('button'); b.id = opts.id; b.textContent = label; b.addEventListener('click', callback); el('sceneRow').appendChild(b); return b; },
    caption: s => caption = s, note: s => el('sceneNote').textContent = s,
    solved: () => ready = true, sfx: () => {}, say: () => {}, register: () => {},
    drag: (node, handlers) => drags[node.id] = handlers
  };
  spec.steps[index].setup(ctx);
  assert.equal(ready, false);
  const key = (id, value) => { const e = new window.Event('keydown', { bubbles: true, cancelable: true }); e.key = value; el(id).dispatchEvent(e); };
  const click = id => { assert.ok(!el(id).disabled, id + ' disabled'); el(id).click(); };
  if (index === 1) {
    key('cfGroups', 'Enter'); assert.equal(ready, false);
    key('cfGroups', 'End'); assert.equal(el('cfGroups').getAttribute('aria-valuenow'), '3');
    assert.equal(ready, false); key('cfGroups', ' '); assert.ok(caption.includes('6 · 3x'));
  }
  if (index === 3) {
    key('cfX', 'End'); key('cfX', 'Enter'); assert.equal(ready, false);
    click('cfX-minus'); for (let k = 0; k < 3; k++) click('cfNumber-plus');
    for (let k = 0; k < 2; k++) click('cfY-plus');
    assert.equal(ready, false); click('cfMonomialCheck'); assert.ok(caption.includes('6x²y²(2x − 3y + 1)'));
  }
  if (index === 5) {
    assert.ok(el('cfOpenBranch').disabled); key('cfUnit', 'Enter'); assert.equal(ready, false);
    key('cfUnit', 'ArrowRight'); key('cfUnit', 'Enter'); assert.equal(ready, false);
    for (let k = 0; k < 3; k++) { click('cfOpenBranch'); assert.equal(ready, k === 2); }
    assert.ok(caption.includes('−8x³ + 12x² − 4x'));
  }
  assert.equal(ready, true);
  for (const id of Object.keys(drags)) {
    assert.equal(el(id).getAttribute('tabindex'), '0'); assert.equal(el(id).getAttribute('role'), 'slider');
    assert.ok(el(id).getAttribute('aria-valuetext'));
  }
  console.log('scene ' + index + ': synthetic controls, gating and ARIA PASS; not a browser test');
}
console.log('exact nine-step structure PASS');
```

## פתיחה סמלית שמורה של כל האפשרויות

```python
import re
from pathlib import Path
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application
source = Path('src/games/specs/common-factor-grade9.js').read_text()
blocks = re.findall(r'opts: \[(.*?)\n      \],', source, re.S)
variables = dict(zip('tabzpq', sp.symbols('t a b z p q')))
transformations = standard_transformations + (implicit_multiplication_application,)
def parse(text):
    for old, new in [('²', '**2'), ('³', '**3'), ('⁴', '**4'), ('−', '-')]:
        text = text.replace(old, new)
    return sp.expand(parse_expr(text, local_dict=variables, transformations=transformations))
targets = ['24t + 36', '20a³b² − 30a²b⁴', '−15z² + 10z − 5', '8p²q + 12pq² + 4pq']
expected_equivalent = [[True, False, True, False], [True, True, False, False], [False, True, False, False], [False, True, False, True]]
correct_indexes = [2, 0, 1, 3]
assert len(blocks) == 4
for step, block, target, expected, correct in zip([2, 4, 6, 7], blocks, targets, expected_equivalent, correct_indexes):
    options = re.findall(r'\{ t: m\(\x27([^\x27]*)\x27\)', block)
    assert len(options) == 4
    results = []
    for value in options:
        expanded = parse(value)
        same = sp.expand(expanded - parse(target)) == 0
        results.append(same)
        print(f'quiz {step}: {value} -> {expanded}; equivalent={same}')
    assert results == expected
    assert results[correct]
assert sp.gcd(24, 36) == 12
assert sp.gcd(20, 30) == 10
assert sp.gcd(sp.gcd(8, 12), 4) == 4
print('all 16 expansions and numerical GCDs PASS')
```
