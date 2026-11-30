/** Public worksheet navigation. All destinations come from the published student catalog. */
const grades = 'אבגדהוזחט';
const gradePattern = /(?:[בלמ]?כיתה|grade)\s*([1-9אבגדהוזחט])(?=$|[^\p{L}\p{N}])/giu;
const levelPattern = /(?:[בל]?רמ[הת]\s*([אב])(?=$|[^\p{L}\p{N}])|(?:[בל]?רמ[הת]\s*)?מצוינות|level\s*([abc])\b)/giu;
const worksheet = /(?:^|[^\p{L}\p{N}])[ובלמה]?(?:דף|דפי|דפים)(?=$|[^\p{L}\p{N}])|\bworksheets?\b/iu;
const requestWords = new Set(('אני אנחנו תלמיד תלמידה תלמידים תלמידות בכיתה לכיתה אפשר אשמח בבקשה רוצה רוצים צריכה צריך אפשרי לקבל שלח תשלח תני תן תנו לי לנו לפתוח מצא למצוא מחפש מחפשת איפה היכן יש מה הדף דף דפי דפים עבודה העבודה הקיים קיים קיימים מתאים מתאימים קישור לינק ישיר להורדה להדפסה pdf רמה ברמה תרגול תרגילי לתרגול לתרגל לתלמידים כדי בנושא נושא של על את מתוך מאגר המאגר באתר').split(' '));

// Conversation around the request (e.g. "האם יש לכם" or "תוכלו לשלוח לי").
const requestIntroWords = new Set('היי שלום האם אולי במקרה לך לכם לכן אצלך אצלכם אצלכן אתה את אתם אתן יכול יכולה יכולים יכולות תוכל תוכלי תוכלו לשלוח לתת להראות'.split(' '));

// A request to locate the sheet can follow its topic ("איפה מוצאים אותו?").
const sheetLocationQuestion = /(?:^|[^\p{L}\p{N}])(?:איפה|היכן)\s+(?:(?:אפשר|ניתן)\s+)?(?:למצוא|מוצאים|מוצאות|לפתוח|פותחים|פותחות)\s+(?:אותו|אותה|אותם|אותן)(?=$|[^\p{L}\p{N}])/gu;
const problemTypePrefix = /^[ובל]?(?:בעיות|בעיית|שאלות|שאלת|תרגילים)$/u;

function clean(value) {
  return String(value || '').slice(0, 700).toLowerCase().replace(/־/g, ' ')
    .replace(/[\u0591-\u05C7׳״"']/g, '').replace(/\s+/g, ' ').trim();
}

const requestGrades = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י', 'יא', 'יב'];
const namedGrades = /(?:כית(?:ה|ות|ת)|\bgrades?)\s*([0-9]+|[א-י]{1,2})(?![\p{L}\p{N}])(?:\s*[-–—]\s*([0-9]+|[א-י]{1,2})(?![\p{L}\p{N}]))?/gu;

export function outsideSchoolGradeRequest(value, awaitingGrade = false) {
  const text = clean(String(value || '').replace(/־/g, '-'));
  if (/(?:^|[^\p{L}])(?:[בל]יסודי|בית (?:ה)?ספר (?:ה)?(?:יסודי|תיכון)|(?:דפי? עבודה|חומר|תרגילים) [בל]תיכון|elementary|high school)(?!\p{L})/u.test(text)) return true;
  const marks = [...text.matchAll(namedGrades)].flatMap(match => [match[1], match[2]].filter(Boolean));
  if (awaitingGrade && /^(?:[0-9]+|[א-י]{1,2})$/.test(text)) marks.push(text);
  return marks.some(mark => ![7, 8, 9].includes(/^\d+$/.test(mark) ? Number(mark) : requestGrades.indexOf(mark) + 1));
}

function words(text) {
  return text.match(/[\p{L}\p{N}]+/gu) || [];
}

const creationVerb = /(?:^|[^\p{L}])(?:להכין|תכינ[וי]?|תכין|הכן|ליצור|תיצור|צרי|צור|לבנות|תבנ[הוי]|בנה|בני|בנו|לייצר|תייצר[וי]?|להפיק|תפיק[וי]?|הפק|להרכיב|תרכיב[וי]?|כתוב|תכתוב|compose|generate|create|build|make)(?=$|[^\p{L}])/iu;

/** Worksheet creation and picking exercises use the separate teacher workflow. */
export function isWorksheetAuthoringRequest(message) {
  const text = clean(message);
  return worksheet.test(text) && (creationVerb.test(text) || /(?:הכנת|יצירת|בניית|ייצור|הפקת|כתיבת)\s+(?:דף|דפי|דפים)/u.test(text));
}

export function isStudentWorksheetQuery(message) {
  const text = clean(message);
  if (!worksheet.test(text)) return false;
  const schoolSheet = /(?:דף|דפי|דפים)\s+(?:[הל]?(?:עבודה|תרגול)|קיי[םמ]|בנושא)|\bworksheets?\b/i.test(text);
  if (!schoolSheet && !text.match(gradePattern) && !text.match(levelPattern)) return false;
  if (isWorksheetAuthoringRequest(text)) return false;
  return !/שיעור(?!י בית)|(?:דף|עמוד) (?:הבית|המשחקים|המורים|הבלוג)|תבחר|בחרו לי|בחר לי|לבחור (?:תרגיל|שאל|סעיף)|(?:\d+|כמה)\s+(?:תרגילים|שאלות|סעיפים)|פתרו(?![א-ת])|תפתור|לפתור|איך פותרים|רמז|מה התשובה|מבחן חדש|לדף מורים|אזור המורים|\b(?:lesson|solve|hint)\b/i.test(text);
}

function matchesWord(asked, catalogWord) {
  if (asked === catalogWord) return true;
  // Hebrew prepositions attach to the word, as in "באחוזים" and "וריבוע".
  const unprefix = word => word.length >= 3 ? word.replace(/^[ובלה]/u, '') : word;
  return unprefix(asked) === catalogWord || asked === unprefix(catalogWord) || unprefix(asked) === unprefix(catalogWord);
}

function topicLink(row) {
  return { label: 'כיתה ' + grades[row.grade - 1] + '׳ · ' + row.title, href: '/worksheets?grade=' + row.grade + '&topic=' + row.topicId };
}

function choices(answer, links) {
  return { answer, primary: links[0], chips: links.slice(1) };
}

export function findStudentWorksheet(message, rows) {
  if (!isStudentWorksheetQuery(message)) return null;
  if (outsideSchoolGradeRequest(message)) return { answer: 'נועם AI זמין לכיתות ז׳–ט׳.', primary: null, chips: [] };
  const text = clean(message);
  const mentionedGrades = [...text.matchAll(gradePattern)];
  // A review title can also name the earlier grade ("חזרה מכיתה ז׳").
  const gradeMatch = mentionedGrades.find(match => !match[0].startsWith('מכיתה')) || mentionedGrades[0];
  const grade = gradeMatch ? Number(gradeMatch[1]) || grades.indexOf(gradeMatch[1]) + 1 : null;
  const levelMatch = [...text.matchAll(levelPattern)].at(-1);
  const level = levelMatch && (levelMatch[2] || (levelMatch[1] === 'א' ? 'a' : levelMatch[1] === 'ב' ? 'b' : 'c'));
  function subjectWords(value) {
    return words(value.replace(gradePattern, ' ').replace(levelPattern, ' '))
      .filter(word => !requestWords.has(word) && !requestWords.has(word.replace(/^[ובלמה]/u, '')));
  }
  // Keep topic qualifiers on either side of the worksheet noun, including numbers.
  // Only the introduction can discard pronouns and other conversational wording.
  const worksheetStart = text.search(worksheet);
  const introduction = subjectWords(text.slice(0, worksheetStart)).filter(word => !requestIntroWords.has(word));
  const query = introduction.concat(subjectWords(text.slice(worksheetStart).replace(sheetLocationQuestion, ' ')));
  const catalogLink = { label: 'מאגר דפי העבודה', href: grade ? '/worksheets?grade=' + grade : '/worksheets' };
  const candidates = rows.filter(row => [7, 8, 9].includes(row.grade) && (!grade || row.grade === grade));
  if (!query.length) return choices(grade ? 'באיזה נושא תרצו דף עבודה?' : 'לאיזו כיתה ובאיזה נושא תרצו דף עבודה?', [catalogLink]);

  // Prefer a catalog title over a secondary match on edition wording or search terms.
  const titleMatches = candidates.filter(row => {
    const title = words(clean(row.title));
    return query.every(q => title.some(t => matchesWord(q, t)));
  });
  const covered = title => subjectWords(clean(title)).every(t => query.some(q => matchesWord(q, t)));
  const fullTitle = titleMatches.filter(row => covered(row.title));
  const mainTitle = titleMatches.filter(row => covered(row.title.split(/[—–:]/u)[0]));
  const bestTitle = fullTitle.length ? fullTitle : mainTitle.length ? mainTitle : titleMatches;
  let matches = bestTitle.length ? bestTitle : candidates.filter(row => {
    const terms = words(clean(row.title + ' ' + (row.terms || '')));
    return query.every(q => terms.some(t => matchesWord(q, t)));
  });

  // A student may call the catalog topic "תנועה" by the name "בעיות תנועה".
  // After literal titles and search terms, require the entire remaining topic title.
  if (!matches.length && query.length > 1 && problemTypePrefix.test(query[0])) {
    const subject = query.slice(1);
    matches = candidates.filter(row => {
      const title = subjectWords(clean(row.title));
      return title.length === subject.length && title.every((word, i) => matchesWord(subject[i], word));
    });
  }

  if (!matches.length) return choices('לא מצאתי התאמה ברורה. אפשר לכתוב את שם הנושא כפי שהוא מופיע במאגר ואת הכיתה.', [catalogLink]);
  if (matches.length > 1) {
    const options = matches.slice(0, 3).map(topicLink);
    if (matches.length > 3) options.push(catalogLink);
    return choices('מצאתי כמה דפים מתאימים. איזה מהם תרצו לפתוח?', options);
  }

  const row = matches[0];
  const name = 'כיתה ' + grades[row.grade - 1] + '׳ · ' + row.title;
  const selected = level && row.levels.find(entry => entry.key === level);
  const available = selected ? [selected] : row.levels;
  const links = available.map(entry => ({ label: name + ' · ' + entry.label, href: entry.href }));
  if (!links.length) return choices('אפשר לראות את הדפים הזמינים לנושא במאגר.', [topicLink(row)]);
  if (selected || (!level && links.length === 1)) return choices('הנה דף העבודה שביקשתם. ' + links[0].label + '.', links);
  return choices(level ? 'הרמה שביקשתם אינה זמינה לדף הזה. אלו הרמות שפורסמו לנושא.' : 'מצאתי את דף העבודה. בחרו רמה לפתיחה.', links);
}
