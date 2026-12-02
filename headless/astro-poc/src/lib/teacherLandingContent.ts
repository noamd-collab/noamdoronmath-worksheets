/** Public landing copy shared by the page, site search and site guide. */
export const TEACHER_LANDING_PATH = '/teachers';
export const TEACHER_TOOL_PATH = '/teachers/app';
export const TEACHER_LANDING_TITLE = 'אזור המורים: דפי עבודה וכלי הוראה | נועם דורון מתמטיקה';
export const TEACHER_LANDING_DESCRIPTION =
  'כלי בחירת שאלות, הדפסה וייצוא ל־Word לאחר התחברות עם Google ורכישת גישה. מידע על התנסות ביצירת דפי עבודה חדשים לפי הכיתה והחומר שנלמד.';

/**
 * Whether a paid subscription can create new sheets with AI today.
 * Noam decided on 2 Dec 2026 that the subscription includes AI generation
 * («המנוי כולל יצירה ב-AI»). The generation quota still knows only the owner
 * and a trial window, so until it accepts paying teachers the pages say
 * "soon" instead of promising it. The quota for a paid subscription (ten
 * sheets a week, PAID_GENERATION_WEEKLY_LIMIT) is in the migration
 * 20261202120000_teacher_generation_paid_weekly.sql. Turn this on only after
 * that migration is applied and the generator passes reliably, not before.
 * While it is off, the generation API also shows a paid account the closed
 * trial, whatever the database answers.
 */
export const PAID_GENERATION_OPEN = false;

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
    answer: 'חשבון Google וגישה בתשלום לאזור המורים. אחרי ההתחברות והרכישה אפשר לבחור שאלות מהמאגר לפי כיתה, נושא ורמה, להרכיב דף אחד, להדפיס אותו או לייצא אותו ל־Word.',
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
