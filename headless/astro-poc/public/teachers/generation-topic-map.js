/* Maps every teacher-catalog topic onto a worker chapter in generation-curriculum.json.
   The curriculum file stays hash-pinned. This file only chooses which chapter id to send
   and which site title the lesson must name. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.NoamGenerationTopics = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SITE_GROUPS = JSON.parse(String.raw`{"1":[{"label":"מספרים ומנייה","reduced":false,"ids":[1,2,3,12]},{"label":"חיבור וחיסור","reduced":false,"ids":[4,5,6,7,8,9,16,19,23]},{"label":"חשיבה, דפוסים ושוויון","reduced":false,"ids":[10,11,13]},{"label":"בעיות מילוליות","reduced":false,"ids":[14,22]},{"label":"גיאומטריה ומדידות","reduced":false,"ids":[15,17,18,20]},{"label":"נתונים","reduced":false,"ids":[21]}],"2":[{"label":"מספרים עד 1000","reduced":false,"ids":[1,2,3,13,14,15]},{"label":"חיבור וחיסור","reduced":false,"ids":[4,5,6,7,8,9,10]},{"label":"כפל וחילוק","reduced":false,"ids":[16,17,18,19,20]},{"label":"דפוסים, חשיבה וסיכום","reduced":false,"ids":[21,22,30]},{"label":"בעיות מילוליות וכסף","reduced":false,"ids":[11,24]},{"label":"שברים ראשונים","reduced":false,"ids":[26]},{"label":"מדידות וזמן","reduced":false,"ids":[23,25]},{"label":"גיאומטריה","reduced":false,"ids":[28,29]},{"label":"נתונים","reduced":false,"ids":[12]}],"3":[{"label":"מספרים וערך מקום","reduced":false,"ids":[1,2,3,4,5]},{"label":"חיבור וחיסור בטור","reduced":false,"ids":[6,7]},{"label":"כפל וחילוק","reduced":false,"ids":[9,10,21]},{"label":"שברים","reduced":false,"ids":[11]},{"label":"בעיות מילוליות","reduced":false,"ids":[8]},{"label":"גיאומטריה","reduced":false,"ids":[12,13,14,16,17,18,23]},{"label":"מדידות, היקף וכסף","reduced":false,"ids":[15,19,22,25]},{"label":"נתונים","reduced":false,"ids":[20,24]}],"4":[{"label":"מספרים גדולים","reduced":false,"ids":[1,2]},{"label":"חיבור וחיסור","reduced":false,"ids":[3,4,5]},{"label":"כפל, חילוק וסדר פעולות","reduced":false,"ids":[6,7,8,9,10]},{"label":"שברים והתחלקות","reduced":false,"ids":[11,12,13,14,15]},{"label":"גיאומטריה","reduced":false,"ids":[16,17,18,19,20,26,27,28,29]},{"label":"מדידות, שטח והיקף","reduced":false,"ids":[21,22,23,24]},{"label":"נתונים","reduced":false,"ids":[25]},{"label":"סיכום","reduced":false,"ids":[31]}],"5":[{"label":"מספרים ופעולות","reduced":false,"ids":[1,2,3,4,5,6]},{"label":"שברים","reduced":false,"ids":[7,8,9,10,11,12,13,14,15,32]},{"label":"מספרים עשרוניים","reduced":false,"ids":[28,29,30]},{"label":"גיאומטריה","reduced":false,"ids":[18,19,20,23,24,35]},{"label":"שטח והיקף","reduced":false,"ids":[22,25,26,27,31]},{"label":"מדידות","reduced":false,"ids":[21]},{"label":"נתונים וחקר","reduced":false,"ids":[16,17,33,34]}],"6":[{"label":"כפל וחילוק שברים","reduced":false,"ids":[1,2,3,4,5,6,7,8]},{"label":"מספרים עשרוניים","reduced":false,"ids":[9,10]},{"label":"גופים, נפח ושטח פנים","reduced":false,"ids":[11,12,13,14,15]},{"label":"אחוזים, יחס וקנה מידה","reduced":false,"ids":[18,19,20,21,22]},{"label":"גיאומטריה","reduced":false,"ids":[16,26]},{"label":"מספרים ופעולות","reduced":false,"ids":[23]},{"label":"נתונים","reduced":false,"ids":[24,25]},{"label":"סיכום וחשיבה","reduced":false,"ids":[17,27]}],"7":[{"label":"ספטמבר","reduced":false,"ids":[8,1,11]},{"label":"אוקטובר","reduced":false,"ids":[2,9,12,13]},{"label":"נובמבר","reduced":false,"ids":[10,3,4,5,15,14,17,50]},{"label":"דצמבר","reduced":false,"ids":[6,7,18,19,22,23]},{"label":"ינואר","reduced":false,"ids":[21,29,20,24]},{"label":"פברואר","reduced":false,"ids":[25,26,27,28,30]},{"label":"מרץ","reduced":false,"ids":[33,32,34,35,36,37,38,39,40,42,43]},{"label":"אפריל","reduced":false,"ids":[41,45,46]},{"label":"מאי","reduced":false,"ids":[31,44,47,48]},{"label":"יוני","reduced":false,"ids":[16,49]}],"8":[{"label":"אלגברה ומשוואות","reduced":false,"ids":[2,3,47,48,49,52,53]},{"label":"פונקציות","reduced":false,"ids":[19,20,21,27,28,29,30,31,32]},{"label":"יחס, אחוזים וקנה מידה","reduced":false,"ids":[4,5,6,7,8,9]},{"label":"נתונים, סטטיסטיקה והסתברות","reduced":false,"ids":[67,16,17,18,22,23,24,25,50,51,61,66]},{"label":"מידול","reduced":false,"ids":[33,46]},{"label":"גאומטריה","reduced":false,"ids":[36,37,38,65,39,40,41,42,43,44,45,62]},{"label":"שורשים, פיתגורס וגופים","reduced":false,"ids":[10,11,12,13,14,15,54,63]},{"label":"שילוב, הרחבה והערכה","reduced":false,"ids":[26,55,58,59,64]},{"label":"תמיכה ואבחון","reduced":false,"ids":[1,34,35,60]},{"label":"העמקה","reduced":false,"ids":[56,57]}],"9":[{"label":"אלגברה","reduced":false,"ids":[1,44,45,2,41,42,43,3,6,16,17]},{"label":"פונקציות וגרפים","reduced":false,"ids":[5,8,12,15]},{"label":"גיאומטריה — מרובעים ומשולשים","reduced":false,"ids":[4,46,7,11,13,14,39,40,19]},{"label":"גיאומטריה — חזרה והעמקה לקראת התיכון","reduced":false,"ids":[21,22,23,24,25,26,27,28,29,30,31,32,37,38]},{"label":"בעיות, סטטיסטיקה והסתברות","reduced":false,"ids":[9,10,18]},{"label":"מעבר לחטיבה העליונה","reduced":false,"ids":[20]},{"label":"ספטמבר","reduced":true,"ids":[33,36]},{"label":"אוקטובר","reduced":true,"ids":[34,35]}]}`);

  // Longer phrases win. An earlier phrase wins a length tie. `unless` blocks a shorter hit
  // that is only a prefix of a different word (ריבוע inside ריבועית).
  const ANCHORS = [
    [5, 'טבלאות', 'ה16'],
    [5, 'גרפים', 'ה17'],
    [5, 'השלמת שברים', 'ה11'],
    [5, 'בניית צורות', 'ה19'],
    [5, 'מיון לפי תכונות', 'ה19'],
    [7, 'מערכת צירים', 'g7:coordinate_system'],
    [7, 'מספרים מכוונים', 'g7:directed_numbers'],
    [7, 'שאלות מילוליות', 'g7:word_problems'],
    [7, 'מילוליות', 'g7:word_problems'],
    [7, 'חוק הפילוג', 'g7:algebraic_expressions'],
    [7, 'ביטויים אלגבריים', 'g7:algebraic_expressions'],
    [7, 'ביטוי', 'g7:algebraic_expressions'],
    [7, 'כינוס', 'g7:algebraic_expressions'],
    [7, 'הצבה', 'g7:algebraic_expressions'],
    [7, 'משתנים', 'g7:algebraic_expressions'],
    [7, 'מנסרה', 'g7:solids'],
    [7, 'תיבה', 'g7:solids'],
    [7, 'קובייה', 'g7:solids'],
    [7, 'קוביה', 'g7:solids'],
    [7, 'פיתגורס', 'g7:pythagoras'],
    [7, 'שכיחות', 'g7:data_frequency'],
    [7, 'הסתברות', 'g7:data_frequency'],
    [7, 'איסוף וקריאת', 'g7:data_frequency'],
    [7, 'טרנספורמציות', 'g7:transformations'],
    [7, 'חופפים', 'g7:transformations'],
    [7, 'חזקות', 'g7:powers_roots'],
    [7, 'שורש', 'g7:powers_roots'],
    [7, 'נקודות על גרף', 'g7:points_on_graph'],
    [7, 'שטח משולש', 'g7:areas'],
    [7, 'שטח מלבן', 'g7:areas'],
    [7, 'נעלם', 'g7:equations'],
    [7, 'מפשטים', 'g7:equations'],
    [7, 'חוקיות', 'g7:algebraic_expressions'],
    [7, 'משווא', 'g7:equations'],
    [7, 'שטחים', 'g7:areas'],
    [7, 'שטח', 'g7:areas'],
    [7, 'היקף', 'g7:areas'],
    [7, 'זווית', 'g7:angles'],
    [7, 'משולש', 'g7:angles'],
    [8, 'אי־שוויון', 'g8:inequalities'],
    [8, 'אי שוויון', 'g8:inequalities'],
    [8, 'פיתגורס במרחב', 'g8:pythagoras_3d'],
    [8, 'במרחב', 'g8:pythagoras_3d'],
    [8, 'פיתגורס', 'g8:pythagoras'],
    [8, 'יחס שטחים', 'g8:similarity'],
    [8, 'דמיון', 'g8:similarity'],
    [8, 'חפיפה', 'g8:congruence'],
    [8, 'חפיפת', 'g8:congruence'],
    [8, 'הוכחה גאומטרית', 'g8:congruence'],
    [8, 'ישרים מקבילים', 'g8:congruence'],
    [8, 'טרנספורמציות', 'g8:transformations'],
    [8, 'תיכון', 'g8:triangle_parts'],
    [8, 'שווה־שוקיים', 'g8:triangle_parts'],
    [8, 'שווה שוקיים', 'g8:triangle_parts'],
    [8, 'זווית חיצונית', 'g8:triangle_parts'],
    [8, 'מערכות', 'g8:systems_basic'],
    [8, 'אחוז', 'g8:percentages'],
    [8, 'קנה מידה', 'g8:ratio_scale'],
    [8, 'פרופורצ', 'g8:ratio_scale'],
    [8, 'יחס', 'g8:ratio_scale'],
    [8, 'גליל', 'g8:cylinder_cone'],
    [8, 'חרוט', 'g8:cylinder_cone'],
    [8, 'מעגל', 'g8:cylinder_cone'],
    [8, 'עיגול', 'g8:cylinder_cone'],
    [8, 'הסתברות', 'g8:probability'],
    [8, 'אינטרפולציה', 'g8:inter_extrapolation'],
    [8, 'אקסטרפולציה', 'g8:inter_extrapolation'],
    [8, 'מכנים מספריים', 'g8:word_problems_eq'],
    [8, 'ארגון נתונים', 'g8:data_center'],
    [8, 'עמודות', 'g8:data_center'],
    [8, 'פיקטוגר', 'g8:data_center'],
    [8, 'עוגה', 'g8:data_center'],
    [8, 'דיאגרמ', 'g8:data_center'],
    [8, 'מדד', 'g8:data_center'],
    [8, 'תנועה', 'g8:slope_linear'],
    [8, 'ממוצע', 'g8:data_center'],
    [8, 'חציון', 'g8:data_center'],
    [8, 'שכיחות', 'g8:data_center'],
    [8, 'טווח הנתונים', 'g8:data_center'],
    [8, 'סטטיסטיקה', 'g8:data_center'],
    [8, 'מילול', 'g8:word_problems_eq'],
    [8, 'שיפוע', 'g8:slope_linear'],
    [8, 'קצב', 'g8:slope_linear'],
    [8, 'משוואות ליניאריות', 'g8:word_problems_eq'],
    [8, 'משוואת ישר', 'g8:slope_linear'],
    [8, 'פונקציה', 'g8:functions_intro'],
    [8, 'פונקציות', 'g8:functions_intro'],
    [8, 'קווית', 'g8:functions_intro'],
    [8, 'שילוב גאומטרי', 'g8:congruence'],
    [8, 'חיתוך צירים', 'g8:functions_intro'],
    [8, 'מקבילים לצירים', 'g8:functions_intro'],
    [8, 'שורש', 'g8:pythagoras'],
    [9, 'גיאומטריה חישובית', 'g9m:computational_triangle'],
    [9, 'פונקציה קווית', 'g9m:linear_function'],
    [9, 'קריאת גרפים', 'g9m:graph_reading'],
    [9, 'מערכת הצירים', 'g9m:graph_reading'],
    [9, 'מערכת צירים', 'g9m:graph_reading'],
    [9, 'אחוז', 'g9m:percentages'],
    [9, 'פיתגורס', 'g9m:pythagoras'],
    [9, 'שטח פנים', 'g9m:areas_and_perimeters'],
    [9, 'שטחים', 'g9m:areas_and_perimeters'],
    [9, 'שטח', 'g9m:areas_and_perimeters'],
    [9, 'היקף', 'g9m:areas_and_perimeters'],
    [9, 'מנסרה', 'g9m:areas_and_perimeters'],
    [9, 'משוואות רציונליות', 'g9r:rational_equations'],
    [9, 'רציונל', 'g9r:rational_equations'],
    [9, 'אי־שוויונות ריבועיים', 'g9r:quad_inequalities'],
    [9, 'אי שוויון ריבועי', 'g9r:quad_inequalities'],
    [9, 'פונקציות ריבועיות', 'g9r:quad_func_and_eq'],
    [9, 'פונקציה ריבועית', 'g9r:quad_func_and_eq'],
    [9, 'משוואות ריבועיות', 'g9r:quad_func_and_eq'],
    [9, 'משוואה ריבועית', 'g9r:quad_func_and_eq'],
    [9, 'מערכת משוואות ממעלה שנייה', 'g9r:system_degree_2'],
    [9, 'ממעלה שנייה', 'g9r:system_degree_2'],
    [9, '30', 'g9r:right_triangle_30_60_90'],
    [9, '60', 'g9r:right_triangle_30_60_90'],
    [9, 'תיכון ליתר', 'g9r:right_triangle_median'],
    [9, 'ישרים מקבילים', 'g9r:parallels_trapezoid'],
    [9, 'טרפז', 'g9r:parallels_trapezoid'],
    [9, 'מקבילית', 'g9r:parallelogram'],
    [9, 'מלבן', 'g9r:rectangle'],
    [9, 'מעוין', 'g9r:rhombus'],
    [9, 'דלתון', 'g9r:kite'],
    [9, 'ריבוע', 'g9r:square', 'ריבועי'],
    [9, 'דמיון', 'g9r:similarity'],
    [9, 'שווה־צלעות', 'g9r:isosceles_converse'],
    [9, 'שווה צלעות', 'g9r:isosceles_converse'],
    [9, 'שווה־שוקיים', 'g9r:isosceles_converse'],
    [9, 'שווה שוקיים', 'g9r:isosceles_converse'],
    [9, 'חזרה מכיתה ז', 'g9r:isosceles_converse'],
    [9, 'משולשים מיוחדים', 'g9r:right_triangle_30_60_90'],
    [9, 'חוקי חזקות', 'g9r:powers'],
    [9, 'חזקות', 'g9r:powers'],
    [9, 'שורשים', 'g9r:powers'],
    [9, 'בריבוע', 'g9r:alg_technique'],
    [9, 'הריבועית', 'g9r:quad_func_and_eq'],
    [9, 'ריבועית', 'g9r:quad_func_and_eq'],
    [9, 'שטח משולש', 'g9m:computational_triangle'],
    [9, 'שטח מלבן', 'g9r:rectangle'],
    [9, 'פירוק לגורמים', 'g9r:alg_technique'],
    [9, 'גורם משותף', 'g9r:alg_technique'],
    [9, 'פילוג', 'g9r:alg_technique'],
    [9, 'צמצום', 'g9r:alg_technique'],
    [9, 'שברים אלגבריים', 'g9r:alg_technique'],
    [9, 'הסתברות', 'g9r:probability'],
    [9, 'סטטיסטיקה', 'g9m:statistics'],
    [9, 'מילול', 'g9r:word_problems'],
    [9, 'אוריינ', 'g9r:integrative_literacy'],
    [9, 'אנליט', 'g9r:function_properties'],
    [9, 'קדם אנליזה', 'g9r:function_properties'],
    [9, 'תכונות של פונקציה', 'g9r:function_properties'],
    [9, 'פונקציות', 'g9r:function_properties'],
    [9, 'גרפים', 'g9r:function_properties'],
    [9, 'טרנספורמציות', 'g9r:similarity'],
    [9, 'חופפים', 'g9r:similarity'],
  ];

  const STOP = new Set('של על עם את חלק דף היכרות העמקה חזרה סיכום מסכם מבוא שימושים לכיתה כיתה בין לפי מן גם עוד רק כל זה זו אלה דרך תוך כדי אחרי לפני חד שלב שלבי מסכמת שנתי משימת משימה הערכה אבחון גישור תיקון פערים רשות אינטואיטיבית לקראת התיכון מכיתה ושארית כולל'.split(' '));
  const META = new Set('אבחון חזרה הערכה סיכום גישור משימה משימת שנתית מסכמת מסכם אמצע סוף פערים תיקון שנתי קדם'.split(' '));

  function fold(value) {
    return String(value || '').normalize('NFC').replace(/[\u0591-\u05c7]/g, '').replace(/[״"׳']/g, '').replace(/[־–—-]/g, ' ').replace(/[^\u0590-\u05FF0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function compact(value) { return fold(value).replace(/\s/g, ''); }
  function stem(token) {
    const bare = token.replace(/(?:יות|ות|ים|יה|ית|ה|י)$/u, '');
    return bare.length >= 4 ? bare : token;
  }
  function tokens(value) {
    return fold(value).split(' ').map(stem).filter(token => token.length >= 3 && !STOP.has(token) && !META.has(token));
  }
  function sameToken(left, right) {
    if (left === right) return true;
    const short = left.length <= right.length ? left : right;
    const long = left.length <= right.length ? right : left;
    return short.length >= 4 && long.startsWith(short);
  }

  function indexCurriculum(curriculum) {
    const letters = 'אבגדהו';
    const grades = { g7: 7, g8: 8, g9r: 9, g9m: 9 };
    if (!curriculum || curriculum.version !== 1 || !Array.isArray(curriculum.topics)) return [];
    return curriculum.topics.map(row => {
      if (!Array.isArray(row) || row.length < 5 || typeof row[0] !== 'string') return null;
      const topicId = row[0];
      const elementary = /^[א-ו]/.test(topicId);
      const prefix = topicId.split(':')[0];
      const gradeNumber = elementary ? letters.indexOf(topicId[0]) + 1 : grades[prefix];
      if (!gradeNumber) return null;
      return {
        topicId,
        order: row[1],
        title: row[2],
        domain: row[3],
        concepts: Array.isArray(row[4]) ? row[4] : [],
        gradeNumber,
        levels: prefix === 'g9m' ? ['b'] : prefix === 'g9r' ? ['a', 'e'] : ['b', 'a', 'e'],
      };
    }).filter(Boolean);
  }

  function groupFor(grade, id) {
    const groups = SITE_GROUPS[String(grade)] || SITE_GROUPS[grade] || [];
    return groups.find(group => Array.isArray(group.ids) && group.ids.includes(id)) || null;
  }

  function anchorFor(grade, title, pool) {
    const folded = fold(title);
    let best = null;
    let bestLen = 0;
    for (const [anchorGrade, phrase, topicId, unless] of ANCHORS) {
      if (anchorGrade !== grade || !pool.some(topic => topic.topicId === topicId)) continue;
      const needle = fold(phrase);
      if (!needle || !folded.includes(needle)) continue;
      if (unless && folded.includes(fold(unless))) continue;
      if (needle.length > bestLen) { best = topicId; bestLen = needle.length; }
    }
    return best ? pool.find(topic => topic.topicId === best) : null;
  }

  function scoreTopic(title, chapter) {
    const wanted = compact(title);
    const have = compact(chapter.title);
    if (wanted && wanted === have) return 10000;
    const shorter = Math.min(wanted.length, have.length);
    const longer = Math.max(wanted.length, have.length);
    if (shorter >= 4 && shorter / longer >= 0.62 && (have.includes(wanted) || wanted.includes(have))) return 4000 + shorter;
    const wantedTokens = tokens(title);
    const haveTokens = tokens([chapter.title, ...(chapter.concepts || [])].join(' '));
    let score = 0;
    const used = new Set();
    for (const token of wantedTokens) {
      const index = haveTokens.findIndex((candidate, position) => !used.has(position) && sameToken(token, candidate));
      if (index >= 0) { used.add(index); score += 70 + Math.min(token.length, 10) * 6; }
    }
    return score;
  }

  function reviewChapter(pool) {
    return pool.find(topic => /word_problems|integrative/.test(topic.topicId))
      || pool.find(topic => /אינטגר|סינתז|סיכום|אוריינ|מילול/.test(topic.title))
      || pool.find(topic => topic.domain === 'word_problems')
      || pool[pool.length - 1];
  }

  // Same topic on both grade-9 tracks. Level ב׳ uses the reduced chapter.
  // רמה א׳ and מצוינות use the regular chapter. A chapter missing from this
  // list exists on one track and accepts all three levels.
  const GRADE9_PAIRS = [
    ['g9m:alg_technique_basic', 'g9r:alg_technique'],
    ['g9m:quad_partial', 'g9r:quad_func_and_eq'],
    ['g9m:rectangle', 'g9r:rectangle'],
    ['g9m:rhombus', 'g9r:rhombus'],
    ['g9m:square', 'g9r:square'],
    ['g9m:trapezoid', 'g9r:parallels_trapezoid'],
    ['g9m:parallels_and_parallelogram', 'g9r:parallelogram'],
    ['g9m:kite_and_isosceles', 'g9r:kite'],
    ['g9m:similarity', 'g9r:similarity'],
    ['g9m:probability', 'g9r:probability'],
    ['g9m:word_problems', 'g9r:word_problems'],
    ['g9m:word_problems_integrative', 'g9r:integrative_literacy'],
  ];

  // Regular-track site topics whose anchor used to land on a reduced chapter.
  // Where a regular chapter exists, it is the one sent for רמה א׳ and מצוינות.
  // Statistics, Pythagoras, areas, prisms and coordinate graphs have no
  // regular-track chapter, so they keep that single chapter at every level.
  const GRADE9_REGULAR_CHAPTER = {
    9: 'g9m:statistics',
    24: 'g9m:pythagoras',
    25: 'g9m:pythagoras',
    26: 'g9r:rectangle',
    27: 'g9m:computational_triangle',
    29: 'g9m:areas_and_perimeters',
    30: 'g9m:areas_and_perimeters',
    31: 'g9m:areas_and_perimeters',
    32: 'g9m:graph_reading',
  };

  function grade9LevelPlan(topicId) {
    const pair = GRADE9_PAIRS.find(row => row[0] === topicId || row[1] === topicId);
    if (pair) return { levels: ['b', 'a', 'e'], levelChapters: { b: pair[0], a: pair[1], e: pair[1] } };
    return { levels: ['b', 'a', 'e'], levelChapters: { b: topicId, a: topicId, e: topicId } };
  }

  const TITLE_OVERRIDES = [
    [8, 'משוואות ליניאריות', 'g8:word_problems_eq'],
    [8, 'מכנים מספריים', 'g8:word_problems_eq'],
    [8, 'שינויים עוקבים', 'g8:percentages'],
    [8, 'אוריינות וביקורת ייצוג', 'g8:data_center'],
    [2, 'מאות עשרות ויחידות', 'ב15'],
    [2, 'ממיינים ומשווים מספרים עד 1000', 'ב15'],
    [1, 'הרכבה ופירוק', 'א04'],
    [9, 'משולשים מיוחדים — חזרה מכיתה ז׳', 'g9r:isosceles_converse'],
    [9, 'שטחים ב׳ חלק 1 — מקבילית וטרפז — לכיתה ט׳', 'g9r:parallels_trapezoid'],
  ];

  function chooseChapter(grade, title, pool, reduced) {
    const forced = TITLE_OVERRIDES.find(rule => rule[0] === grade && compact(rule[1]) === compact(title));
    if (forced) {
      const chosen = pool.find(topic => topic.topicId === forced[2]);
      if (chosen) return chosen;
    }
    const exact = pool.filter(topic => compact(topic.title) === compact(title));
    if (exact.length === 1) return exact[0];
    if (exact.length > 1) {
      const preferred = exact.find(topic => reduced ? topic.topicId.startsWith('g9m:') : topic.topicId.startsWith('g9r:'));
      return preferred || exact[0];
    }
    const anchored = anchorFor(grade, title, pool);
    if (anchored) return anchored;
    const content = tokens(title);
    if (!content.length) return reviewChapter(reduced ? pool.filter(topic => topic.topicId.startsWith('g9m:')) : pool);
    let best = null;
    let bestScore = -1;
    for (const chapter of pool) {
      let score = scoreTopic(title, chapter);
      if (grade === 9 && !reduced && chapter.topicId.startsWith('g9r:')) score += 25;
      if (grade === 9 && reduced && chapter.topicId.startsWith('g9m:')) score += 25;
      if (score > bestScore || (score === bestScore && best && (chapter.order < best.order || (chapter.order === best.order && chapter.topicId < best.topicId)))) {
        best = chapter;
        bestScore = score;
      }
    }
    if (!best || bestScore < 80) return reviewChapter(pool);
    return best;
  }

  function mapTeacherCatalog(teacherCatalog, curriculum) {
    const chapters = indexCurriculum(curriculum);
    if (!chapters.length || !teacherCatalog || !Array.isArray(teacherCatalog.grades)) return null;
    const chapterById = new Map(chapters.map(chapter => [chapter.topicId, chapter]));
    function levelFields(chapter) {
      const plan = grade9LevelPlan(chapter.topicId);
      const conceptsFor = (topicId) => {
        const row = chapterById.get(topicId);
        return row ? row.concepts.slice() : chapter.concepts.slice();
      };
      return {
        levels: plan.levels.slice(),
        levelChapters: { b: plan.levelChapters.b, a: plan.levelChapters.a, e: plan.levelChapters.e },
        levelConcepts: {
          b: conceptsFor(plan.levelChapters.b),
          a: conceptsFor(plan.levelChapters.a),
          e: conceptsFor(plan.levelChapters.e),
        },
      };
    }
    const mapped = [];
    for (const grade of teacherCatalog.grades) {
      if (!grade || !Number.isInteger(grade.grade) || !Array.isArray(grade.topics)) continue;
      const pool = chapters.filter(topic => topic.gradeNumber === grade.grade);
      if (!pool.length) continue;
      const groups = SITE_GROUPS[String(grade.grade)] || [];
      const orderedIds = groups.flatMap(group => group.ids || []);
      const byId = new Map();
      for (const topic of grade.topics) {
        if (!topic || !Number.isInteger(topic.id) || typeof topic.title !== 'string' || !topic.title.trim()) continue;
        byId.set(topic.id, topic);
      }
      if (!byId.size) continue;
      const ids = [...orderedIds.filter(id => byId.has(id)), ...[...byId.keys()].filter(id => !orderedIds.includes(id))];
      ids.forEach((id, index) => {
        const topic = byId.get(id);
        const group = groupFor(grade.grade, id);
        const reduced = group?.reduced === true;
        const limited = reduced ? pool.filter(chapter => chapter.topicId.startsWith('g9m:')) : pool;
        const forcedId = grade.grade === 9 && !reduced ? GRADE9_REGULAR_CHAPTER[id] : undefined;
        const forced = forcedId ? pool.find(chapter => chapter.topicId === forcedId) : null;
        const chapter = forced || chooseChapter(grade.grade, topic.title, limited.length ? limited : pool, reduced);
        if (!chapter) return;
        const baseLabel = group?.label || 'נושאים';
        const category = grade.grade === 9
          ? (reduced ? 'ט׳ מצומצמת' : 'ט׳ רגילה') + ' · ' + baseLabel
          : baseLabel;
        mapped.push({
          topicId: 'c:' + grade.grade + ':' + id,
          workerTopicId: chapter.topicId,
          order: index + 1,
          title: topic.title,
          focusTitle: topic.title,
          gradeNumber: grade.grade,
          category,
          domain: chapter.domain,
          concepts: chapter.concepts.slice(),
          ...levelFields(chapter),
          chapterTitle: chapter.title,
        });
      });
    }
    if (!mapped.length) return null;
    const used = new Set(mapped.map(topic => topic.workerTopicId));
    const gradesWithSiteTopics = new Set(mapped.map(topic => topic.gradeNumber));
    for (const chapter of chapters) {
      if (used.has(chapter.topicId)) continue;
      const prefix = chapter.topicId.split(':')[0];
      const reduced = prefix === 'g9m';
      const trackLabel = chapter.gradeNumber === 9 && curriculum.tracks ? curriculum.tracks[prefix]?.label : '';
      if (!gradesWithSiteTopics.has(chapter.gradeNumber)) {
        mapped.push({
          topicId: chapter.topicId,
          baselineChapter: true,
          order: chapter.order,
          title: trackLabel ? chapter.title + ' · ' + trackLabel : chapter.title,
          focusTitle: chapter.title,
          gradeNumber: chapter.gradeNumber,
          domain: chapter.domain,
          concepts: chapter.concepts.slice(),
          ...levelFields(chapter),
          chapterTitle: chapter.title,
        });
        continue;
      }
      const track = chapter.gradeNumber === 9 ? (reduced ? 'ט׳ מצומצמת' : 'ט׳ רגילה') + ' · ' : '';
      mapped.push({
        topicId: chapter.topicId,
        baselineChapter: true,
        order: 1000 + chapter.order,
        title: chapter.title,
        focusTitle: chapter.title,
        gradeNumber: chapter.gradeNumber,
        category: track + 'נושאים נוספים',
        domain: chapter.domain,
        concepts: chapter.concepts.slice(),
        ...levelFields(chapter),
        chapterTitle: chapter.title,
      });
    }
    return mapped;
  }

  return { mapTeacherCatalog, SITE_GROUPS, grade9LevelPlan, GRADE9_PAIRS, GRADE9_REGULAR_CHAPTER };
});
