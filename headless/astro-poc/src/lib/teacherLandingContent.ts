/** Public landing copy shared by the page, site search and site guide. */
export const TEACHER_LANDING_PATH = '/teachers';
export const TEACHER_TOOL_PATH = '/teachers/app';
export const TEACHER_LANDING_TITLE = 'אזור המורים: דפי עבודה וכלי הוראה | נועם דורון מתמטיקה';
export const TEACHER_LANDING_DESCRIPTION =
  'בוחרים כיתה, נושא ורמה, מרכיבים דף עבודה במתמטיקה מהמאגר, מצרפים תשובות ומדפיסים. ייצוא ל־Word במקורות נתמכים. דף לדוגמה, מסלולים ומחירים.';

export const TEACHER_SAMPLE = {
  pdf: 'https://static.wixstatic.com/ugd/d8e7ad_3d7563584d774bf5958dc6a37ef7e210.pdf',
  poster: '/teachers/landing/division-grade-3-preview.png',
  title: 'חילוק והקשר ההפוך לכפל',
};

// At midnight on December 16 in Jerusalem the roadmap remains, without the dated estimate.
export function showTeacherRoadmapEstimate(now: number): boolean {
  return now < Date.parse('2026-12-16T00:00:00+02:00');
}

/** Teachers FAQ: shown on /teachers and copied once into its FAQPage JSON-LD.
 * Claims stay within what the tool does today (Noam, 19.11.2026). */
export const TEACHER_FAQ: ReadonlyArray<{
  question: string;
  answer: string;
  /** When supplied, the last words of the answer link to the referenced policy. */
  link?: { href: string; label: string };
}> = [
  {
    question: 'מה צריך כדי להתחיל להשתמש בכלי המורים?',
    answer: 'חשבון Google וגישה בתשלום לאזור המורים. אחרי ההתחברות והרכישה אפשר לבחור שאלות מהמאגר לפי כיתה, נושא ורמה, להרכיב דף אחד, להדפיס אותו ולייצא ל־Word במקורות שבהם האפשרות זמינה.',
  },
  {
    question: 'האם הדפים תואמים לתוכנית הלימודים?',
    answer: 'כן. הנושאים מסודרים לפי תוכנית הלימודים במתמטיקה של משרד החינוך, מכיתה א׳ ועד כיתה ט׳. הדפים לא קיבלו אישור רשמי של משרד החינוך.',
  },
  {
    question: 'איך מכינים דפי עבודה דיפרנציאליים לתלמידים ברמות שונות?',
    answer: 'רוב הנושאים באתר מופיעים בשלוש רמות: רמה א׳, רמה ב׳ ומצוינות. אפשר לבחור שאלות מרמות שונות ולהכין דף נפרד לכל קבוצה בכיתה.',
  },
  {
    question: 'אפשר לצרף תשובות לדף שמרכיבים?',
    answer: 'כן. בזמן הרכבת הדף אפשר לבחור אם לצרף אליו את התשובות.',
  },
  {
    question: 'האם אפשר לערוך את דף העבודה ב־Word?',
    answer: 'כן, במקורות שתומכים בייצוא. הכלי מציג מתי ההורדה זמינה. כיום רוב דפי חטיבת הביניים נתמכים, והמרת דפי היסודי נמשכת.',
  },
  {
    question: 'אפשר לבטל את המנוי החודשי?',
    answer: 'המסלול החודשי מתחדש כל חודש עד שמבטלים. הפרטים המלאים בעמוד ביטול עסקה והחזר.',
    link: { href: '/cancellation', label: 'ביטול עסקה והחזר.' },
  },
];

/** Preserve existing bookmarks and AI handoffs, including partial scopes.
 * The existing wizard remains responsible for validating parameter values.
 * Marketing-only query parameters must continue to open the public landing.
 */
const TOOL_PARAMETERS = ['grade', 'topic', 'level', 'edition', 'minutes', 'pick'];

export function legacyTeacherToolRedirect(url: URL): string | null {
  return TOOL_PARAMETERS.some((key) => url.searchParams.has(key))
    ? `${TEACHER_TOOL_PATH}${url.search}${url.hash}`
    : null;
}
