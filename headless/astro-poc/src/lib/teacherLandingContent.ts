/** Public landing copy shared by the page, site search and site guide. */
export const TEACHER_LANDING_PATH = '/teachers';
export const TEACHER_TOOL_PATH = '/teachers/app';
export const TEACHER_LANDING_TITLE = 'אזור המורים: דפי עבודה וכלי הוראה | נועם דורון מתמטיקה';
export const TEACHER_LANDING_DESCRIPTION =
  'כלי בחירת שאלות, הדפסה וייצוא ל־Word בחינם, לאחר התחברות עם Google. אין מנוי ואין תשלום. מחולל הדפים החדש עדיין בבדיקה.';

/**
 * Whether a paid subscription can create new sheets with AI today.
 * Noam decided on 2 Dec 2026 that the subscription includes AI generation
 * («המנוי כולל יצירה ב-AI»), and it opened that day. On 3 Dec 2026 he wrote
 * «כרגע תנעל את איזור המחולל ותרשום ״בקרוב!!!״», so it is closed again: the
 * pages say «בקרוב!!!», the generator page shows only that to a paying
 * teacher, and the generation API refuses a paid account. The owner keeps
 * the generator. Turn this back on only when Noam says so.
 *
 * Access does not follow this flag. On 8 Dec 2026 Noam closed the generator
 * (ZCode and the previous engine) to every account except his own, because
 * it is not ready. A paid subscription and the public trial do not open it.
 */
export const PAID_GENERATION_OPEN = false;

/** Verified Google address that may keep using the closed worksheet generator. */
const GENERATOR_TESTER_EMAIL = 'amiramnoam@gmail.com';

/**
 * The worksheet generator stays open only for Noam's verified Google address.
 * Owner entitlement, a paid period, and a trial do not. The address is the
 * one Auth already verified. A client flag, query, or form field never counts.
 */
export function worksheetGeneratorAllowed(access: { email?: unknown } | null | undefined): boolean {
  if (!access || typeof access.email !== 'string') return false;
  return access.email.trim().toLowerCase() === GENERATOR_TESTER_EMAIL;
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
    answer: 'חשבון Google. אזור המורים בחינם: אחרי ההתחברות אפשר לבחור שאלות מהמאגר לפי כיתה, נושא ורמה, להרכיב דף אחד, להדפיס אותו או לייצא אותו ל־Word. אין מנוי ואין תשלום.',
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
    answer: 'מי שכבר פתח מסלול חודשי: הוראת הקבע ממשיכה עד שמבטלים. הביטול בעמוד המנוי, והפרטים גם בעמוד ביטול עסקה והחזר.',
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
