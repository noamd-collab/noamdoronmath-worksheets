/**
 * The games corner.
 *
 * Every game is one self-contained HTML document built from the shared engine
 * in src/games/engine plus a spec in src/games/specs. The wrapper page at
 * /games/<slug> is the canonical, indexable page; /games/<slug>/play serves the
 * raw document for the iframe and stays out of the index.
 *
 * The two older games (eliyahu-pythagoras, kefel-mekutsar-2) keep their own
 * hand-written files and routes; they are listed here so the corner shows them.
 */
import { isMiddleSchoolGrade } from './grades';

export type GameTheme = {
  ink: string;
  main: string;
  mainDark: string;
  mainSoft: string;
  mainLine: string;
  bgA: string;
  bgB: string;
  bgC: string;
};

export type GameLink = { href: string; label: string };

/**
 * A catalog topic the game teaches: `grade` and `topic` are the grade and the
 * topic id in src/data/catalog.v1.json, the same pair a worksheet link carries
 * (`/worksheets?grade=…&topic=…`).
 *
 * `full` means the game's scenes and questions reach every part of the topic
 * as the catalog describes it. `partial` means it teaches one route through a
 * wider topic, so the topic still needs more routes before it counts as
 * covered. A link alone never makes a topic covered.
 */
export type GameTopicRef = { grade: number; topic: number; coverage: 'full' | 'partial' };

export type EliyahuGame = {
  /** Last path segment under /games. */
  slug: string;
  /** Browser title of the wrapper page. */
  title: string;
  /** H1 of the wrapper page and of the game document. */
  h1: string;
  /** Meta description, shared by the page and the document. */
  description: string;
  /** One line on the corner card. */
  short: string;
  /** Hebrew grade band shown on the card. */
  grade: string;
  /** Sort key for the corner: the first grade the game fits. */
  gradeOrder: number;
  /** Card emoji. */
  emoji: string;
  /** Worksheet pages this game belongs to. */
  links: GameLink[];
  /** Catalog topics this game teaches; drives the coverage map in gameCoverage.ts. */
  topics: GameTopicRef[];
  /** Subject badge for a cross-curricular game; omitted for maths games. */
  subject?: string;
  /** Palette, injected as custom properties into the document. */
  theme: GameTheme;
  /**
   * `engine` games are composed from src/games/specs/<slug>.js.
   * `legacy` games keep their own route and HTML file.
   */
  kind: 'engine' | 'legacy';
  /** Path of the playable document. */
  playPath: string;
  /** Short label kept on the corner card, such as (beta). */
  badge?: string;
};

const INDIGO: GameTheme = {
  ink: '#1e1b4b', main: '#4338ca', mainDark: '#312e81', mainSoft: '#ecebfe',
  mainLine: '#b9b2ee', bgA: '#edecfd', bgB: '#f6f5f1', bgC: '#fdeee4'
};
const TEAL: GameTheme = {
  ink: '#10302e', main: '#1a8a80', mainDark: '#0f5f58', mainSoft: '#dff5f2',
  mainLine: '#8fd3cb', bgA: '#e6f5f2', bgB: '#f6f5f1', bgC: '#fdf3e4'
};
const PLUM: GameTheme = {
  ink: '#3b1142', main: '#9333ea', mainDark: '#6b21a8', mainSoft: '#f4e8ff',
  mainLine: '#d5b0f5', bgA: '#f6edfd', bgB: '#f7f5f2', bgC: '#fdeef4'
};
const EMBER: GameTheme = {
  ink: '#431407', main: '#c2410c', mainDark: '#7c2d12', mainSoft: '#ffe9dd',
  mainLine: '#f6b795', bgA: '#fdeee4', bgB: '#f7f5f1', bgC: '#fdf6e5'
};
const OCEAN: GameTheme = {
  ink: '#0c2340', main: '#1d4ed8', mainDark: '#1e3a8a', mainSoft: '#e2ecff',
  mainLine: '#a3c0f5', bgA: '#e8f0fe', bgB: '#f6f6f2', bgC: '#eef7f4'
};
const FOREST: GameTheme = {
  ink: '#14321f', main: '#15803d', mainDark: '#14532d', mainSoft: '#ddf6e5',
  mainLine: '#8fd6a8', bgA: '#e8f7ec', bgB: '#f7f6f1', bgC: '#fdf3e6'
};
const ROSE: GameTheme = {
  ink: '#4c0519', main: '#be123c', mainDark: '#881337', mainSoft: '#ffe4ec',
  mainLine: '#f6a8c0', bgA: '#fdeaf1', bgB: '#f8f5f2', bgC: '#fdf5e6'
};
const SLATE: GameTheme = {
  ink: '#1e293b', main: '#475569', mainDark: '#334155', mainSoft: '#e8edf5',
  mainLine: '#b3c0d4', bgA: '#eef2f8', bgB: '#f7f6f3', bgC: '#f3f0ea'
};
const AMBER: GameTheme = {
  ink: '#422006', main: '#b45309', mainDark: '#78350f', mainSoft: '#fdf0d8',
  mainLine: '#eeca8e', bgA: '#fdf4e3', bgB: '#f7f5f0', bgC: '#f1f7ef'
};
const CYAN: GameTheme = {
  ink: '#083344', main: '#0e7490', mainDark: '#164e63', mainSoft: '#ddf2f8',
  mainLine: '#8ed2e4', bgA: '#e6f4f9', bgB: '#f6f6f2', bgC: '#fdf1ea'
};

/** The engine games, in corner order. */
export const ENGINE_GAMES: EliyahuGame[] = [
  {
    slug: 'luach-hakefel',
    title: 'משחק סוד לוח הכפל עם אליהו | נועם דורון',
    h1: 'משחק סוד לוח הכפל עם אליהו',
    description: 'שיעור קצר עם אליהו: רואים את הכפל כשטח, ומפרקים תרגיל קשה לשניים קלים.',
    short: 'רואים כפל כמלבן, ומפרקים תרגיל קשה לשניים קלים.',
    grade: 'כיתות ג׳–ד׳',
    gradeOrder: 3,
    emoji: '🟦',
    links: [
      { href: '/multiplication-facts-arrays-grade-3', label: 'עובדות הכפל והמערכים לכיתה ג׳' },
      { href: '/multiplication-multi-digit-grade-4', label: 'כפל רב־ספרתי לכיתה ד׳' }
    ],
    topics: [{ grade: 3, topic: 9, coverage: 'partial' }, { grade: 4, topic: 9, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/luach-hakefel/play'
  },
  {
    slug: 'shivrim-shkulim',
    title: 'משחק שברים שקולים עם אליהו | נועם דורון',
    h1: 'משחק שברים שקולים עם אליהו',
    description: 'שיעור קצר עם אליהו: למה חצי ושני רבעים הם אותו דבר — ואיך משווים שברים בלי לטעות.',
    short: 'חותכים את הפס לחתיכות קטנות יותר, והשבר נשאר אותו שבר.',
    grade: 'כיתות ד׳–ה׳',
    gradeOrder: 4,
    emoji: '🍫',
    links: [
      { href: '/equivalent-fractions-grade-4', label: 'שברים שקולים לכיתה ד׳' },
      { href: '/compare-fractions-decimals-grade-5', label: 'השוואת שברים לכיתה ה׳' }
    ],
    topics: [{ grade: 4, topic: 13, coverage: 'partial' }, { grade: 5, topic: 29, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/shivrim-shkulim/play'
  },
  {
    slug: 'shetach-vehekef',
    title: 'משחק שטח והיקף עם אליהו | נועם דורון',
    h1: 'משחק שטח והיקף עם אליהו',
    description: 'שיעור קצר עם אליהו: בונים מלבנים על רשת ומגלים ששטח זהה לא אומר היקף זהה.',
    short: 'אותו שטח, היקף אחר. בונים על הרשת ורואים.',
    grade: 'כיתות ד׳–ה׳',
    gradeOrder: 4,
    emoji: '📏',
    links: [
      { href: '/area-perimeter-rectangle-grade-4', label: 'שטח והיקף המלבן לכיתה ד׳' },
      { href: '/area-perimeter-rectangles-grade-5', label: 'שטח והיקף לכיתה ה׳' }
    ],
    topics: [{ grade: 4, topic: 22, coverage: 'partial' }, { grade: 5, topic: 25, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/shetach-vehekef/play'
  },
  {
    slug: 'erech-hamakom',
    title: 'משחק ערך המקום והמספר העשרוני עם אליהו | נועם דורון',
    h1: 'משחק ערך המקום והמספר העשרוני עם אליהו',
    description: 'שיעור קצר עם אליהו: מה באמת קורה לספרות כשכופלים ומחלקים ב־10.',
    short: 'הספרות זזות, הנקודה נשארת. כפל וחילוק בעשר בעיניים.',
    grade: 'כיתה ה׳',
    gradeOrder: 5,
    emoji: '🔢',
    links: [
      { href: '/decimal-place-value-grade-5', label: 'ערך המקום במספר עשרוני לכיתה ה׳' },
      { href: '/add-subtract-decimals-grade-5', label: 'חיבור וחיסור עשרוניים לכיתה ה׳' }
    ],
    topics: [{ grade: 5, topic: 28, coverage: 'partial' }, { grade: 5, topic: 30, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/erech-hamakom/play'
  },
  {
    slug: 'nefach-tevah',
    title: 'משחק נפח ושטח פנים של תיבה עם אליהו | נועם דורון',
    h1: 'משחק נפח ושטח פנים של תיבה עם אליהו',
    description: 'שיעור קצר עם אליהו: פותחים את התיבה לפריסה ורואים מאיפה מגיעים הנפח ושטח הפנים.',
    short: 'התיבה נפתחת לפריסה — ושטח הפנים פתאום ברור.',
    grade: 'כיתה ו׳',
    gradeOrder: 6,
    emoji: '📦',
    links: [
      { href: '/box-volume-grade-6', label: 'נפח התיבה לכיתה ו׳' },
      { href: '/box-surface-area-grade-6', label: 'שטח פנים של תיבה לכיתה ו׳' }
    ],
    topics: [{ grade: 6, topic: 14, coverage: 'partial' }, { grade: 6, topic: 13, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/nefach-tevah/play'
  },
  {
    slug: 'achuzim',
    title: 'משחק אחוזים בחיים עם אליהו | נועם דורון',
    h1: 'משחק אחוזים בחיים עם אליהו',
    description: 'שיעור קצר עם אליהו: רשת של מאה משבצות שמסבירה הנחות, מע״מ ואחוז מתוך כמות.',
    short: 'מאה משבצות שמסבירות כל הנחה בחנות.',
    grade: 'כיתות ו׳–ז׳',
    gradeOrder: 6,
    emoji: '🏷️',
    links: [
      { href: '/percent-of-quantity-grade-6', label: 'אחוז מתוך כמות לכיתה ו׳' },
      { href: '/fraction-decimal-percent-grade-6', label: 'שבר, עשרוני ואחוז לכיתה ו׳' }
    ],
    topics: [{ grade: 6, topic: 19, coverage: 'partial' }, { grade: 6, topic: 18, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/achuzim/play'
  },
  {
    slug: 'maznayim',
    title: 'משחק משוואות על מאזניים עם אליהו | נועם דורון',
    h1: 'משחק משוואות על מאזניים עם אליהו',
    description: 'שיעור קצר עם אליהו: כל פעולה במשוואה היא פעולה על שתי הכפות. רואים את זה על מאזניים.',
    short: 'מה שעושים לצד אחד — עושים לשני. אחרת המאזניים נופלים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '⚖️',
    links: [
      { href: '/equations-basics-grade-7', label: 'יסודות המשוואה לכיתה ז׳' },
      { href: '/equations-advanced-grade-7', label: 'משוואות מתקדמות לכיתה ז׳' },
      { href: '/two-step-equations-grade-7', label: 'משוואות דו־שלביות לכיתה ז׳' }
    ],
    topics: [
      { grade: 7, topic: 34, coverage: 'partial' },
      { grade: 7, topic: 35, coverage: 'full' }
    ],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/maznayim/play'
  },
  {
    slug: 'tzayid-hazaviyot',
    title: 'משחק ציד הזוויות עם אליהו | נועם דורון',
    h1: 'משחק ציד הזוויות עם אליהו',
    description: 'שיעור קצר עם אליהו: זוויות צמודות, קודקודיות ומתאימות — ואיך מוצאים זווית בלי מד־זווית.',
    short: 'זווית אחת ידועה. כל השאר מתגלות בשרשרת.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '📐',
    links: [
      { href: '/adjacent-vertical-angles-grade-7', label: 'זוויות צמודות וקודקודיות לכיתה ז׳' },
      { href: '/parallel-lines-angles-grade-8', label: 'זוויות במקבילים לכיתה ח׳' }
    ],
    topics: [{ grade: 7, topic: 12, coverage: 'full' }, { grade: 8, topic: 62, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/tzayid-hazaviyot/play'
  },
  {
    slug: 'misparim-shliliim',
    title: 'משחק מספרים שליליים עם אליהו | נועם דורון',
    h1: 'משחק מספרים שליליים עם אליהו',
    description: 'שיעור קצר עם אליהו: ציר המספרים כמעלית — חיבור וחיסור של שליליים בלי בלבול.',
    short: 'מעלית שעולה ויורדת. מינוס מינוס סוף סוף מובן.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🛗',
    links: [
      { href: '/signed-numbers-grade-7', label: 'מספרים מכוונים לכיתה ז׳' },
      { href: '/number-line-absolute-value-grade-7', label: 'ציר המספרים וערך מוחלט לכיתה ז׳' }
    ],
    topics: [{ grade: 7, topic: 2, coverage: 'full' }, { grade: 7, topic: 1, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/misparim-shliliim/play'
  },
  {
    slug: 'shipua-kavi',
    title: 'משחק השיפוע של הפונקציה הקווית עם אליהו | נועם דורון',
    h1: 'משחק השיפוע של הפונקציה הקווית עם אליהו',
    description: 'שיעור קצר עם אליהו: מזיזים ישר בגרירה, בכפתורים או בחיצים, ורואים מה עושים m ו־b לגרף.',
    short: 'מזיזים את הישר בגרירה, בכפתורים או בחיצים, והנוסחה משתנה איתו.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📈',
    links: [
      { href: '/linear-function-grade-8', label: 'הפונקציה הקווית לכיתה ח׳' },
      { href: '/linear-function-grade-9', label: 'הפונקציה הקווית לכיתה ט׳' }
    ],
    topics: [{ grade: 8, topic: 29, coverage: 'partial' }, { grade: 9, topic: 34, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/shipua-kavi/play'
  },
  {
    slug: 'mapat-hatsirim',
    title: 'משחק מפת הצירים וקנה המידה עם אליהו | נועם דורון',
    h1: 'משחק מפת הצירים וקנה המידה עם אליהו',
    description: 'שיעור קצר עם אליהו: מזיזים נקודה על מערכת צירים בגרירה, בכפתורים או בחיצים, קוראים את שיעוריה ובוחרים קנה מידה שמכניס את כל הנקודות למפה.',
    short: 'בוחרים קנה מידה, וכל הנקודות נכנסות למפה.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🗺️',
    links: [{ href: '/coordinate-plane-scale-grade-7', label: 'מערכת צירים וקנה מידה לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 8, coverage: 'full' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/mapat-hatsirim/play'
  },
  {
    slug: 'bituyim-shkulim',
    title: 'משחק כינוס איברים וחוק הפילוג עם אליהו | נועם דורון',
    h1: 'משחק כינוס איברים וחוק הפילוג עם אליהו',
    description: 'שיעור קצר עם אליהו: פותחים סוגריים, ממיינים איברים דומים ומגלים מתי שני ביטויים שקולים באמת.',
    short: 'פותחים חבילות, ממיינים כרטיסים ומקבלים ביטוי שקול.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🧪',
    links: [{ href: '/combining-like-terms-grade-7', label: 'כינוס איברים וחוק הפילוג לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 29, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/bituyim-shkulim/play'
  },
  {
    slug: 'sadnat-hayachasim',
    title: 'משחק יחס ופרופורציה עם אליהו | נועם דורון',
    h1: 'משחק יחס ופרופורציה עם אליהו',
    description: 'שיעור קצר עם אליהו: משכפלים חבילות של אסימונים, מחלקים כמות לפי יחס ומבחינים בין פרופורציה ישרה להפוכה.',
    short: 'חבילה אחת של יחס, משוכפלת עד שהכמות מתחלקת.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🧮',
    links: [{ href: '/ratio-proportion-grade-8', label: 'יחס ופרופורציה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 4, coverage: 'full' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/sadnat-hayachasim/play'
  },
  {
    slug: 'chatsiyon',
    title: 'משחק החציון עם אליהו | נועם דורון',
    h1: 'משחק החציון עם אליהו',
    description: 'שיעור קצר עם אליהו: מסדרים כרטיסי נתונים, מוצאים את האמצע ומשווים בין החציון לממוצע כשמופיע ערך קיצוני.',
    short: 'מסדרים את הכרטיסים, והאמצע מתגלה.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🎯',
    links: [{ href: '/median-grade-8', label: 'החציון לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 24, coverage: 'full' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/chatsiyon/play'
  },
  {
    slug: 'sadnat-hagormim',
    title: 'משחק פירוק לגורמים עם אליהו | נועם דורון',
    h1: 'משחק פירוק לגורמים עם אליהו',
    description: 'שיעור קצר עם אליהו: מוציאים גורם משותף, מפרקים טרינום למכפלה ופותרים משוואה עם שבר אלגברי בלי לאבד את תחום ההגדרה.',
    short: 'הופכים סכום למכפלה, ופותחים בחזרה כדי לבדוק.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🔧',
    links: [{ href: '/factoring-grade-9', label: 'פירוק לגורמים לכיתה ט׳' }],
    topics: [
      { grade: 9, topic: 2, coverage: 'partial' },
      { grade: 9, topic: 41, coverage: 'partial' },
      { grade: 9, topic: 42, coverage: 'partial' },
      { grade: 9, topic: 43, coverage: 'partial' }
    ],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/sadnat-hagormim/play'
  },
  {
    slug: 'maabadat-haparabolot',
    title: 'משחק הפונקציה הריבועית עם אליהו | נועם דורון',
    h1: 'משחק הפונקציה הריבועית עם אליהו',
    description: 'שיעור קצר עם אליהו: מזיזים את קודקוד הפרבולה בגרירה, בכפתורים או בחיצים, מוצאים אפסים וציר סימטריה ובודקים איפה ישר חותך את הגרף.',
    short: 'מזיזים את הקודקוד בגרירה, בכפתורים או בחיצים, והנוסחה זזה איתו.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🎢',
    links: [{ href: '/quadratic-function-grade-9', label: 'הפונקציה הריבועית לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 5, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/maabadat-haparabolot/play'
  },
  {
    slug: 'chok-hasimanim',
    title: 'משחק חוק הסימנים עם אליהו | נועם דורון',
    h1: 'משחק חוק הסימנים עם אליהו',
    description: 'שיעור קצר עם אליהו: למה מינוס כפול מינוס יוצא פלוס, איך סופרים סימנים במכפלה ובחילוק ומה קורה בביטוי עם סוגריים.',
    short: 'סופרים כמה מינוסים יש, ויודעים מראש מה הסימן.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '➖',
    links: [
      { href: '/multiplying-signed-numbers-grade-7', label: 'כפל מספרים מכוונים לכיתה ז׳' },
      { href: '/dividing-signed-numbers-grade-7', label: 'חילוק מספרים מכוונים לכיתה ז׳' },
      { href: '/order-of-operations-signed-numbers-grade-7', label: 'סדר פעולות במספרים מכוונים לכיתה ז׳' }
    ],
    topics: [
      { grade: 7, topic: 3, coverage: 'full' },
      { grade: 7, topic: 4, coverage: 'partial' },
      { grade: 7, topic: 5, coverage: 'partial' }
    ],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/chok-hasimanim/play'
  },
  {
    slug: 'migdal-hechezkot',
    title: 'משחק החזקות והשורש הריבועי עם אליהו | נועם דורון',
    h1: 'משחק החזקות והשורש הריבועי עם אליהו',
    description: 'שיעור קצר עם אליהו: בונים ריבוע מאריחים, רואים מה עושה המעריך, ולומדים איך השורש הריבועי מחזיר אותנו אל הצלע.',
    short: 'בונים ריבוע מאריחים, וחוזרים ממנו אל הצלע.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🧱',
    links: [
      { href: '/powers-grade-7', label: 'חזקות לכיתה ז׳' },
      { href: '/square-root-grade-7', label: 'שורש ריבועי לכיתה ז׳' }
    ],
    topics: [
      { grade: 7, topic: 6, coverage: 'partial' },
      { grade: 7, topic: 7, coverage: 'partial' }
    ],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/migdal-hechezkot/play'
  },
  {
    slug: 'schum-hazaviyot',
    title: 'משחק סכום הזוויות במשולש ובמרובע עם אליהו | נועם דורון',
    h1: 'משחק סכום הזוויות במשולש ובמרובע עם אליהו',
    description: 'שיעור קצר עם אליהו: מצמידים את שלוש פינות המשולש לקו ישר, מגלים את הזווית החיצונית ומחלקים מרובע לשני משולשים.',
    short: 'שלוש הפינות של המשולש מתיישרות לקו אחד.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '📐',
    links: [{ href: '/triangle-quadrilateral-angle-sum-grade-7', label: 'סכום הזוויות במשולש ובמרובע לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 14, coverage: 'full' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/schum-hazaviyot/play'
  },
  {
    slug: 'maznayim-2',
    title: 'משחק המשוואות בשני שלבים עם אליהו | נועם דורון',
    h1: 'משחק המשוואות בשני שלבים עם אליהו',
    description: 'שיעור קצר עם אליהו: מורידים את אותו דבר משני הצדדים, מבודדים את הנעלם גם כשהוא בשני האגפים, ובודקים את הפתרון.',
    short: 'אותו דבר משני הצדדים, עד ש־x נשאר לבד.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '⚖️',
    links: [
      { href: '/two-step-equations-grade-7', label: 'משוואות דו־שלביות לכיתה ז׳' },
      { href: '/equations-both-sides-word-problems-grade-7', label: 'הנעלם בשני האגפים לכיתה ז׳' },
      { href: '/linear-equations-grade-8', label: 'משוואות ליניאריות לכיתה ח׳' }
    ],
    topics: [
      { grade: 7, topic: 35, coverage: 'partial' },
      { grade: 7, topic: 39, coverage: 'full' },
      { grade: 8, topic: 2, coverage: 'partial' }
    ],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/maznayim-2/play'
  },
  {
    slug: 'maabadat-hakubiyot',
    title: 'משחק ההסתברות והקובייה עם אליהו | נועם דורון',
    h1: 'משחק ההסתברות והקובייה עם אליהו',
    description: 'שיעור קצר עם אליהו: בונים את מרחב התוצאות, מטילים קובייה שוב ושוב ורואים איך השכיחות היחסית מתקרבת אל ההסתברות.',
    short: 'מטילים הרבה פעמים, והמספרים מתיישבים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🎲',
    links: [
      { href: '/probability-introduction-grade-7', label: 'הסתברות לכיתה ז׳' },
      { href: '/relative-frequency-experiments-grade-7', label: 'שכיחות יחסית וניסויים לכיתה ז׳' }
    ],
    topics: [
      { grade: 7, topic: 28, coverage: 'full' },
      { grade: 7, topic: 27, coverage: 'partial' },
      { grade: 7, topic: 26, coverage: 'partial' }
    ],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/maabadat-hakubiyot/play'
  },
  {
    slug: 'mechonat-hapunktsiyot',
    title: 'משחק מכונת הפונקציות עם אליהו | נועם דורון',
    h1: 'משחק מכונת הפונקציות עם אליהו',
    description: 'שיעור קצר עם אליהו: מכניסים מספר למכונה, מגלים את הכלל, כותבים אותו בסימון f(x) ובודקים מה כן פונקציה ומה לא.',
    short: 'מכניסים מספר, מקבלים תוצאה, ומגלים את הכלל.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '⚙️',
    links: [
      { href: '/function-concept-grade-8', label: 'מושג הפונקציה לכיתה ח׳' },
      { href: '/function-notation-grade-8', label: 'סימון פונקציה לכיתה ח׳' }
    ],
    topics: [
      { grade: 8, topic: 19, coverage: 'full' },
      { grade: 8, topic: 20, coverage: 'full' }
    ],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/mechonat-hapunktsiyot/play'
  },
  {
    slug: 'shnei-yesharim',
    title: 'משחק מערכת שתי המשוואות עם אליהו | נועם דורון',
    h1: 'משחק מערכת שתי המשוואות עם אליהו',
    description: 'שיעור קצר עם אליהו: מזיזים שני ישרים עד שהם נפגשים, קוראים את נקודת החיתוך ומוצאים אותה שוב בדרך האלגברית.',
    short: 'שני ישרים, נקודה אחת שמתאימה לשניהם.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🎯',
    links: [
      { href: '/systems-of-equations-grade-8', label: 'מערכת משוואות לכיתה ח׳' },
      { href: '/systems-algebraic-solution-grade-8', label: 'פתרון אלגברי של מערכת לכיתה ח׳' }
    ],
    topics: [
      { grade: 8, topic: 47, coverage: 'full' },
      { grade: 8, topic: 48, coverage: 'partial' }
    ],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/shnei-yesharim/play'
  },
  {
    slug: 'nuschat-hashorashim',
    title: 'משחק המשוואה הריבועית ונוסחת השורשים עם אליהו | נועם דורון',
    h1: 'משחק המשוואה הריבועית ונוסחת השורשים עם אליהו',
    description: 'שיעור קצר עם אליהו: רואים איפה הפרבולה חותכת את הציר, מציבים בנוסחת השורשים ובודקים מה הדיסקרימיננטה מספרת.',
    short: 'הדיסקרימיננטה מגלה כמה פתרונות יש, עוד לפני החישוב.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🔎',
    links: [{ href: '/quadratic-equations-grade-9', label: 'משוואות ריבועיות לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 6, coverage: 'full' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/nuschat-hashorashim/play'
  },
  {
    slug: 'mad-hazavit',
    title: 'משחק מד הזווית עם אליהו | נועם דורון',
    h1: 'משחק מד הזווית עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מודדים זוויות במד זווית, מסווגים אותן ומשלימים ל־90° ול־180°. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מודדים זוויות במד זווית, מסווגים אותן ומשלימים ל־90° ול־180°.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '📐',
    links: [{ href: '/angles-introduction-measurement-grade-7', label: 'זוויות לכיתה ז׳' }, { href: '/angles-review-grade-7', label: 'זוויות — דף חזרה לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 11, coverage: 'full' }, { grade: 7, topic: 13, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/mad-hazavit/play'
  },
  {
    slug: 'chukiyot-vedfusim',
    title: 'משחק ציידי החוקיות עם אליהו | נועם דורון',
    h1: 'משחק ציידי החוקיות עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מגלים את הכלל שמאחורי סדרת ציורים ומספרים ובונים ביטוי לאיבר הכללי. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מגלים את הכלל שמאחורי סדרת ציורים ומספרים ובונים ביטוי לאיבר הכללי.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔁',
    links: [{ href: '/number-patterns-grade-7', label: 'חוקיות לכיתה ז׳' }, { href: '/patterns-and-graphs-grade-7', label: 'חוקיות וגרפים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 21, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/chukiyot-vedfusim/play'
  },
  {
    slug: 'mechonat-hahatsava',
    title: 'משחק מכונת ההצבה עם אליהו | נועם דורון',
    h1: 'משחק מכונת ההצבה עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מתרגמים סיפור לביטוי אלגברי ומציבים בו מספרים, גם שליליים. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מתרגמים סיפור לביטוי אלגברי ומציבים בו מספרים, גם שליליים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '⚙️',
    links: [{ href: '/algebraic-expressions-grade-7', label: 'ביטויים אלגבריים לכיתה ז׳' }, { href: '/algebraic-language-grade-7', label: 'שפה אלגברית לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 22, coverage: 'partial' }, { grade: 7, topic: 23, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/mechonat-hahatsava/play'
  },
  {
    slug: 'model-hashetach',
    title: 'משחק מודל השטח עם אליהו | נועם דורון',
    h1: 'משחק מודל השטח עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: חותכים מלבן לחלקים ורואים למה a(b+c)=ab+ac — עד מכפלת שני סוגריים. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'חותכים מלבן לחלקים ורואים למה a(b+c)=ab+ac — עד מכפלת שני סוגריים.',
    grade: 'כיתות ז׳–ט׳',
    gradeOrder: 7,
    emoji: '🧱',
    links: [{ href: '/equations-advanced-grade-7', label: 'סוגריים וחוק הפילוג לכיתה ז׳' }, { href: '/distributive-law-grade-9', label: 'חוק הפילוג המורחב לכיתה ט׳' }],
    topics: [{ grade: 7, topic: 38, coverage: 'partial' }, { grade: 9, topic: 1, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/model-hashetach/play'
  },
  {
    slug: 'tavlat-hashkichut',
    title: 'משחק טבלת השכיחות עם אליהו | נועם דורון',
    h1: 'משחק טבלת השכיחות עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: אוספים נתונים גולמיים, בונים טבלת שכיחות ועמודות שמספרות את האמת. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'אוספים נתונים גולמיים, בונים טבלת שכיחות ועמודות שמספרות את האמת.',
    grade: 'כיתות ז׳–ח׳',
    gradeOrder: 7,
    emoji: '📊',
    links: [
      { href: '/data-collection-reading-grade-7', label: 'איסוף וקריאת מידע לכיתה ז׳' }, { href: '/frequency-grade-7', label: 'שכיחות לכיתה ז׳' }, { href: '/bar-charts-pictograms-grade-8', label: 'עמודות ופיקטוגרמות לכיתה ח׳' },
      { href: '/statistics-grade-8', label: 'ארגון נתונים לכיתה ח׳' }
    ],
    topics: [
      { grade: 7, topic: 24, coverage: 'partial' }, { grade: 7, topic: 25, coverage: 'full' }, { grade: 8, topic: 17, coverage: 'partial' },
      { grade: 8, topic: 16, coverage: 'partial' }
    ],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/tavlat-hashkichut/play'
  },
  {
    slug: 'diagramat-haouga',
    title: 'משחק דיאגרמת העוגה עם אליהו | נועם דורון',
    h1: 'משחק דיאגרמת העוגה עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מתרגמים אחוזים למעלות וחותכים עוגה שמסכמת בדיוק ל־100%. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מתרגמים אחוזים למעלות וחותכים עוגה שמסכמת בדיוק ל־100%.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🥧',
    links: [{ href: '/pie-charts-grade-8', label: 'דיאגרמת עוגה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 18, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/diagramat-haouga/play'
  },
  {
    slug: 'merchav-hatotsaot',
    title: 'משחק מרחב התוצאות עם אליהו | נועם דורון',
    h1: 'משחק מרחב התוצאות עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: בונים את כל התוצאות האפשריות ומחשבים הסתברות של אירוע. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'בונים את כל התוצאות האפשריות ומחשבים הסתברות של אירוע.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🎲',
    links: [{ href: '/probability-sample-space-grade-8', label: 'מרחב תוצאות לכיתה ח׳' }, { href: '/probability-experiments-fairness-grade-8', label: 'ניסוי והוגנות לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 50, coverage: 'partial' }, { grade: 8, topic: 51, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/merchav-hatotsaot/play'
  },
  {
    slug: 'ee-shivyon-batsir',
    title: 'משחק אי־שוויון על הציר עם אליהו | נועם דורון',
    h1: 'משחק אי־שוויון על הציר עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: פותרים אי־שוויון, מסמנים אותו על הציר וזוכרים מתי הסימן מתהפך. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'פותרים אי־שוויון, מסמנים אותו על הציר וזוכרים מתי הסימן מתהפך.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '↔️',
    links: [{ href: '/inequalities-grade-8', label: 'אי־שוויון לכיתה ח׳' }, { href: '/graphical-inequalities-grade-8', label: 'אי־שוויון גרפי לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 52, coverage: 'partial' }, { grade: 8, topic: 53, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/ee-shivyon-batsir/play'
  },
  {
    slug: 'chafifat-meshulashim',
    title: 'משחק חפיפת משולשים עם אליהו | נועם דורון',
    h1: 'משחק חפיפת משולשים עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מתאימים צלעות וזוויות ובודקים איזה משפט חפיפה באמת מספיק. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מתאימים צלעות וזוויות ובודקים איזה משפט חפיפה באמת מספיק.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔺',
    links: [{ href: '/triangle-congruence-grade-8', label: 'חפיפת משולשים לכיתה ח׳' }, { href: '/congruence-theorems-grade-8', label: 'משפטי חפיפה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 36, coverage: 'partial' }, { grade: 8, topic: 37, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/chafifat-meshulashim/play'
  },
  {
    slug: 'yesharim-makbilim',
    title: 'משחק ישרים מקבילים עם אליהו | נועם דורון',
    h1: 'משחק ישרים מקבילים עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: גוררים חותך בין שני מקבילים ומגלים אילו זוויות שוות ואילו משלימות ל־180°. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'גוררים חותך בין שני מקבילים ומגלים אילו זוויות שוות ואילו משלימות ל־180°.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🛤️',
    links: [
      { href: '/parallel-lines-angles-grade-9', label: 'זוויות בין מקבילים לכיתה ט׳' }, { href: '/co-interior-angles-grade-9', label: 'זוויות חד־צדדיות לכיתה ט׳' },
      { href: '/parallel-lines-angles-grade-8', label: 'זוויות בין ישרים מקבילים לכיתה ח׳' }
    ],
    topics: [
      { grade: 9, topic: 50, coverage: 'partial' }, { grade: 9, topic: 51, coverage: 'partial' },
      { grade: 8, topic: 62, coverage: 'partial' }
    ],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/yesharim-makbilim/play'
  },
  {
    slug: 'mashvim-shvarim',
    title: 'משחק משווים שברים עם אליהו | נועם דורון',
    h1: 'משחק משווים שברים עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: משווים שברים על אותו שלם, בעזרת רצועות וישר מספרים. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'משווים שברים על אותו שלם, בעזרת רצועות וישר מספרים.',
    grade: 'כיתות ד׳–ו׳',
    gradeOrder: 4,
    emoji: '◆',
    subject: 'מתמטיקה',
    links: [{ href: '/compare-fractions-decimals-grade-5', label: 'השוואת שברים לכיתה ה׳' }],
    topics: [{ grade: 5, topic: 29, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/mashvim-shvarim/play'
  },
  {
    slug: 'masaa-baolam',
    title: 'משחק מסע בעולם עם אליהו | נועם דורון',
    h1: 'משחק מסע בעולם עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מוצאים מדינות על מפת העולם ומחברים אותן ליבשות. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מוצאים מדינות על מפת העולם ומחברים אותן ליבשות.',
    grade: 'כיתות ה׳–ח׳',
    gradeOrder: 5,
    emoji: '◆',
    subject: 'גאוגרפיה',
    links: [],
    topics: [],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/masaa-baolam/play'
  },
  {
    slug: 'masaa-shel-tipa',
    title: 'משחק מסע של טיפה עם אליהו | נועם דורון',
    h1: 'משחק מסע של טיפה עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מלווים טיפה דרך אידוי, עיבוי, משקעים וזרימה. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מלווים טיפה דרך אידוי, עיבוי, משקעים וזרימה.',
    grade: 'כיתות ג׳–ו׳',
    gradeOrder: 3,
    emoji: '◆',
    subject: 'מדעים',
    links: [],
    topics: [],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/masaa-shel-tipa/play'
  },
  {
    slug: 'milim-vetmunot',
    title: 'משחק מילים ותמונות עם אליהו | נועם דורון',
    h1: 'משחק מילים ותמונות עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מחברים מילים באנגלית לאיורים, ומגלים את המילה בתוך משפט. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מחברים מילים באנגלית לאיורים, ומגלים את המילה בתוך משפט.',
    grade: 'כיתות ג׳–ו׳',
    gradeOrder: 3,
    emoji: '◆',
    subject: 'אנגלית',
    links: [],
    topics: [],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/milim-vetmunot/play'
  },
  {
    slug: 'tzir-hazman',
    title: 'משחק ציר הזמן עם אליהו | נועם דורון',
    h1: 'משחק ציר הזמן עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מסדרים אירועים על ציר זמן ומשווים מרחקים בין שנים. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מסדרים אירועים על ציר זמן ומשווים מרחקים בין שנים.',
    grade: 'כיתות ה׳–ח׳',
    gradeOrder: 5,
    emoji: '◆',
    subject: 'היסטוריה',
    links: [{ href: '/coordinate-plane-scale-grade-7', label: 'מערכת צירים וקנה מידה לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 8, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/tzir-hazman/play'
  },
  {
    slug: 'sipur-vedmut',
    title: 'משחק סיפור ודמות עם אליהו | נועם דורון',
    h1: 'משחק סיפור ודמות עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מחברים דמויות לסיפוריהן ומסדרים את מהלך הסיפור. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מחברים דמויות לסיפוריהן ומסדרים את מהלך הסיפור.',
    grade: 'כיתות ג׳–ו׳',
    gradeOrder: 3,
    emoji: '◆',
    subject: 'תנ״ך ומורשת',
    links: [],
    topics: [],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/sipur-vedmut/play'
  },
  {
    slug: 'kod-batzadim',
    title: 'משחק קוד בצעדים עם אליהו | נועם דורון',
    h1: 'משחק קוד בצעדים עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: בונים רצף הוראות, מתקנים שגיאה ומגלים חזרות בקוד. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'בונים רצף הוראות, מתקנים שגיאה ומגלים חזרות בקוד.',
    grade: 'כיתות ד׳–ח׳',
    gradeOrder: 4,
    emoji: '◆',
    subject: 'תכנות',
    links: [{ href: '/patterns-multistep-grade-6', label: 'חוקיות ובעיות רב־שלביות לכיתה ו׳' }],
    topics: [{ grade: 6, topic: 27, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/kod-batzadim/play'
  },
  {
    slug: 'tslilim-vetavim',
    title: 'משחק צלילים ותווים עם אליהו | נועם דורון',
    h1: 'משחק צלילים ותווים עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מגלים איך מיקום התו קשור לגובה הצליל, ומנגנים מנגינה קצרה. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מגלים איך מיקום התו קשור לגובה הצליל, ומנגנים מנגינה קצרה.',
    grade: 'כיתות ג׳–ו׳',
    gradeOrder: 3,
    emoji: '◆',
    subject: 'מוזיקה',
    links: [],
    topics: [],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/tslilim-vetavim/play'
  },
  {
    slug: 'kefel-bezek',
    title: 'משחק כפל בזק עם אליהו | נועם דורון',
    h1: 'משחק כפל בזק עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מוצאים עובדות כפל מהר, בעזרת פירוק, זוגות ותרגול קצר. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מוצאים עובדות כפל מהר, בעזרת פירוק, זוגות ותרגול קצר.',
    grade: 'כיתות ג׳–ה׳',
    gradeOrder: 3,
    emoji: '◆',
    subject: 'מתמטיקה',
    links: [{ href: '/multiplication-facts-arrays-grade-3', label: 'עובדות הכפל לכיתה ג׳' }],
    topics: [{ grade: 3, topic: 9, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/kefel-bezek/play'
  },
  {
    slug: 'zchuyot-veachrayut',
    title: 'משחק זכויות ואחריות עם אליהו | נועם דורון',
    h1: 'משחק זכויות ואחריות עם אליהו',
    description: 'שיעור אינטראקטיבי בעברית עם אליהו: מבחינים בין זכות, חובה חוקית ואחריות בחיי היומיום. משחקים בגרירה, בכפתורים או במקלדת, מקבלים משוב מידי ומסיימים עם דוח מיומנויות.',
    short: 'מבחינים בין זכות, חובה חוקית ואחריות בחיי היומיום.',
    grade: 'כיתות ה׳–ח׳',
    gradeOrder: 5,
    emoji: '◆',
    subject: 'אזרחות',
    links: [],
    topics: [],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/zchuyot-veachrayut/play'
  },
  {
    slug: 'bonim-minsara',
    title: 'משחק התיבה והמנסרה המשולשת עם אליהו | נועם דורון',
    h1: 'משחק התיבה והמנסרה המשולשת עם אליהו',
    description: 'שיעור קצר עם אליהו: ממלאים תיבה בשכבות של קוביות, חוצים אותה למנסרה משולשת, ופורסים את המנסרה כדי לחשב את שטח הפנים.',
    short: 'שטח הבסיס כפול הגובה — בתיבה ובמנסרה.',
    grade: 'כיתות ז׳–ט׳',
    gradeOrder: 7,
    emoji: '🧊',
    links: [
      { href: '/box-and-cube-grade-7', label: 'תיבה וקובייה לכיתה ז׳' },
      { href: '/solids-box-cube-prism-grade-7', label: 'מנסרה משולשת לכיתה ז׳' },
      { href: '/triangular-prism-volume-grade-9', label: 'נפח המנסרה המשולשת לכיתה ט׳' },
      { href: '/triangular-prism-surface-area-grade-9', label: 'שטח הפנים של המנסרה לכיתה ט׳' }
    ],
    topics: [
      { grade: 7, topic: 20, coverage: 'partial' },
      { grade: 7, topic: 47, coverage: 'full' },
      { grade: 7, topic: 48, coverage: 'partial' },
      { grade: 9, topic: 30, coverage: 'partial' },
      { grade: 9, topic: 31, coverage: 'partial' }
    ],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/bonim-minsara/play'
  },
  {
    slug: 'galgal-haigul',
    title: 'משחק העיגול והגליל עם אליהו | נועם דורון',
    h1: 'משחק העיגול והגליל עם אליהו',
    description: 'שיעור קצר עם אליהו: מגלגלים גלגל כדי למצוא את ההיקף, מסדרים גזרות של עיגול למלבן כדי למצוא את השטח, ופורסים גליל לשטח פנים ונפח.',
    short: 'גלגל אחד מסתובב — ו־π מופיע על הסרגל.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🛞',
    links: [
      { href: '/circle-area-circumference-grade-8', label: 'מעגל ועיגול לכיתה ח׳' },
      { href: '/cylinder-surface-area-grade-8', label: 'שטח הפנים של הגליל לכיתה ח׳' },
      { href: '/cylinder-volume-grade-8', label: 'נפח הגליל לכיתה ח׳' }
    ],
    topics: [
      { grade: 8, topic: 63, coverage: 'full' },
      { grade: 8, topic: 13, coverage: 'full' },
      { grade: 8, topic: 14, coverage: 'partial' }
    ],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/galgal-haigul/play'
  },
  {
    slug: 'gozrim-umadbikim',
    title: 'משחק שטח המקבילית, הטרפז והמצולע המורכב עם אליהו | נועם דורון',
    h1: 'משחק שטח המקבילית, הטרפז והמצולע המורכב עם אליהו',
    description: 'שיעור קצר עם אליהו: גוזרים משולש מהמקבילית והופכים אותה למלבן, מצמידים שני טרפזים למקבילית, ומפרקים מצולע מורכב לצורות מוכרות.',
    short: 'גוזרים, מזיזים ומדביקים — והנוסחה של השטח מתגלה לבד.',
    grade: 'כיתות ז׳–ט׳',
    gradeOrder: 7,
    emoji: '✂️',
    links: [
      { href: '/area-parallelogram-trapezoid-composite-grade-7', label: 'שטח מקבילית, טרפז ומצולע מורכב לכיתה ז׳' },
      { href: '/parallelogram-trapezoid-area-grade-9', label: 'שטח מקבילית וטרפז לכיתה ט׳' },
      { href: '/composite-polygons-area-grade-9', label: 'שטח מצולעים מורכבים לכיתה ט׳' }
    ],
    topics: [
      { grade: 7, topic: 45, coverage: 'full' },
      { grade: 7, topic: 46, coverage: 'partial' },
      { grade: 9, topic: 28, coverage: 'partial' },
      { grade: 9, topic: 29, coverage: 'partial' }
    ],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/gozrim-umadbikim/play'
  },
  {
    slug: 'maazan-hamemutsa',
    title: 'משחק הממוצע, הטווח ובחירת המדד עם אליהו | נועם דורון',
    h1: 'משחק הממוצע, הטווח ובחירת המדד עם אליהו',
    description: 'שיעור קצר עם אליהו: מיישרים מגדלי קוביות כדי לראות מהו ממוצע, מוצאים נתון חסר, משווים פיזור בעזרת הטווח ובוחרים את המדד המתאים.',
    short: 'מיישרים את המגדלים — והממוצע מופיע.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📊',
    links: [
      { href: '/mean-grade-8', label: 'הממוצע לכיתה ח׳' },
      { href: '/data-range-grade-8', label: 'טווח הנתונים לכיתה ח׳' },
      { href: '/choosing-measure-of-center-grade-8', label: 'בחירת מדד לכיתה ח׳' }
    ],
    topics: [
      { grade: 8, topic: 22, coverage: 'full' },
      { grade: 8, topic: 23, coverage: 'full' },
      { grade: 8, topic: 25, coverage: 'partial' }
    ],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/maazan-hamemutsa/play'
  },
  {
    slug: 'mishpachat-hamerubaim',
    title: 'משחק משפחת המרובעים עם אליהו | נועם דורון',
    h1: 'משחק משפחת המרובעים עם אליהו',
    description: 'שיעור קצר עם אליהו: בונים מרובע משני אלכסונים, מגלים מתי הוא מקבילית, מלבן, מעוין, ריבוע או דלתון, ומחשבים שטח לפי האלכסונים.',
    short: 'האלכסונים מגלים איזה מרובע לפניך.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🪁',
    links: [
      { href: '/parallelogram-grade-9', label: 'המקבילית לכיתה ט׳' },
      { href: '/rectangle-grade-9', label: 'המלבן לכיתה ט׳' },
      { href: '/rhombus-grade-9', label: 'המעוין לכיתה ט׳' },
      { href: '/square-grade-9', label: 'הריבוע לכיתה ט׳' },
      { href: '/trapezoid-grade-9', label: 'הטרפז לכיתה ט׳' },
      { href: '/kite-grade-9', label: 'הדלתון לכיתה ט׳' }
    ],
    topics: [
      { grade: 9, topic: 7, coverage: 'partial' },
      { grade: 9, topic: 11, coverage: 'partial' },
      { grade: 9, topic: 13, coverage: 'partial' },
      { grade: 9, topic: 14, coverage: 'partial' },
      { grade: 9, topic: 39, coverage: 'partial' },
      { grade: 9, topic: 46, coverage: 'partial' }
    ],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/mishpachat-hamerubaim/play'
  },
  {
    slug: 'motsim-et-hayashar',
    title: 'משחק משוואת הישר וחיתוך הצירים עם אליהו | נועם דורון',
    h1: 'משחק משוואת הישר וחיתוך הצירים עם אליהו',
    description: 'שיעור קצר עם אליהו: מוצאים איפה הישר חותך את הצירים, בונים משוואת ישר משתי נקודות ומכירים את הישרים המקבילים לצירים.',
    short: 'שתי נקודות מספיקות כדי לכתוב את משוואת הישר.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📍',
    links: [
      { href: '/axis-intercepts-grade-8', label: 'חיתוך צירים לכיתה ח׳' },
      { href: '/equation-of-a-line-grade-8', label: 'משוואת ישר לכיתה ח׳' },
      { href: '/lines-parallel-to-axes-grade-8', label: 'ישרים מקבילים לצירים לכיתה ח׳' }
    ],
    topics: [
      { grade: 8, topic: 30, coverage: 'full' },
      { grade: 8, topic: 31, coverage: 'full' },
      { grade: 8, topic: 32, coverage: 'full' }
    ],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/motsim-et-hayashar/play'
  },
  {
    slug: 'shinui-baachuzim',
    title: 'משחק שינוי באחוזים ושינויים עוקבים עם אליהו | נועם דורון',
    h1: 'משחק שינוי באחוזים ושינויים עוקבים עם אליהו',
    description: 'שיעור קצר עם אליהו: הופכים עלייה וירידה באחוזים לכפל, מחשבים אחוז שינוי, ומגלים למה עלייה וירידה של 10% לא מחזירות לאותו מחיר.',
    short: 'עלייה של 20% היא כפל ב־1.2 — וכך גם שני שינויים ברצף.',
    grade: 'כיתות ח׳–ט׳',
    gradeOrder: 8,
    emoji: '🏷️',
    links: [
      { href: '/percent-change-grade-8', label: 'שינוי באחוזים לכיתה ח׳' },
      { href: '/successive-percent-changes-grade-8', label: 'שינויים עוקבים לכיתה ח׳' },
      { href: '/percentage-problems-grade-8', label: 'בעיות אחוזים לכיתה ח׳' },
      { href: '/percentages-grade-9', label: 'אחוזים לכיתה ט׳' }
    ],
    topics: [
      { grade: 8, topic: 6, coverage: 'partial' },
      { grade: 8, topic: 7, coverage: 'partial' },
      { grade: 8, topic: 8, coverage: 'full' },
      { grade: 8, topic: 9, coverage: 'full' },
      { grade: 9, topic: 53, coverage: 'full' }
    ],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/shinui-baachuzim/play'
  },
  {
    slug: 'zchuchit-hamagdelet',
    title: 'משחק דמיון משולשים עם אליהו | נועם דורון',
    h1: 'משחק דמיון משולשים עם אליהו',
    description: 'שיעור קצר עם אליהו: מגדילים משולש ורואים שהצלעות מוכפלות והזוויות נשמרות, מגלים ששתי זוויות מספיקות, ולמה השטח גדל פי k בריבוע.',
    short: 'מגדילים פי 2 — והשטח גדל פי 4.',
    grade: 'כיתות ח׳–ט׳',
    gradeOrder: 8,
    emoji: '🔍',
    links: [
      { href: '/similar-triangles-grade-8', label: 'דמיון משולשים לכיתה ח׳' },
      { href: '/similar-triangles-area-ratio-grade-8', label: 'יחס שטחים לכיתה ח׳' },
      { href: '/similar-triangles-grade-9', label: 'דמיון משולשים לכיתה ט׳' },
      { href: '/triangle-similarity-aa-grade-9', label: 'משפט ז.ז לכיתה ט׳' }
    ],
    topics: [
      { grade: 8, topic: 43, coverage: 'full' },
      { grade: 8, topic: 45, coverage: 'full' },
      { grade: 9, topic: 19, coverage: 'full' },
      { grade: 9, topic: 40, coverage: 'full' }
    ],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/zchuchit-hamagdelet/play'
  },
  {
    slug: 'algebraic-fractions-grade9',
    title: 'צמצום שברים אלגבריים עם אליהו | נועם דורון',
    h1: 'צמצום שברים אלגבריים עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מצמצמים גורמים ולא איברים, ושומרים את תחום ההצבה.',
    short: 'מצמצמים גורמים ולא איברים, ושומרים את תחום ההצבה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🧮',
    links: [{ href: '/algebraic-fractions-grade-9', label: 'צמצום שברים אלגבריים' }],
    topics: [{ grade: 9, topic: 3, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/algebraic-fractions-grade9/play'
  },
  {
    slug: 'analytic-geometry-grade9',
    title: 'גיאומטריה אנליטית עם אליהו | נועם דורון',
    h1: 'גיאומטריה אנליטית עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מחשבים אמצע, שיפוע ומרחק בין נקודות במישור.',
    short: 'מחשבים אמצע, שיפוע ומרחק בין נקודות במישור.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '📍',
    links: [{ href: '/analytic-geometry-grade-9', label: 'גיאומטריה אנליטית' }],
    topics: [{ grade: 9, topic: 15, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/analytic-geometry-grade9/play'
  },
  {
    slug: 'data-detective',
    title: 'סטטיסטיקה עם אליהו | נועם דורון',
    h1: 'סטטיסטיקה עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: קוראים מערכי נתונים ובוחרים מדדים מתאימים.',
    short: 'קוראים מערכי נתונים ובוחרים מדדים מתאימים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '📊',
    links: [{ href: '/statistics-grade-9', label: 'סטטיסטיקה' }],
    topics: [{ grade: 9, topic: 9, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/data-detective/play'
  },
  {
    slug: 'hypotenuse-median',
    title: 'משולש ישר־זווית — התיכון ליתר עם אליהו | נועם דורון',
    h1: 'משולש ישר־זווית — התיכון ליתר עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מיישמים את משפט התיכון ליתר והמשפט ההפוך.',
    short: 'מיישמים את משפט התיכון ליתר והמשפט ההפוך.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '📐',
    links: [{ href: '/median-to-hypotenuse-grade-9', label: 'משולש ישר־זווית — התיכון ליתר' }],
    topics: [{ grade: 9, topic: 48, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/hypotenuse-median/play'
  },
  {
    slug: 'isosceles-proof',
    title: 'משולש שווה־שוקיים עם אליהו | נועם דורון',
    h1: 'משולש שווה־שוקיים עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מסיקים זוויות ונימוקים במשולש שווה־שוקיים.',
    short: 'מסיקים זוויות ונימוקים במשולש שווה־שוקיים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🔺',
    links: [
      { href: '/isosceles-triangle-grade-9', label: 'משולש שווה־שוקיים' },
      { href: '/isosceles-triangle-properties-grade-8', label: 'משולש שווה־שוקיים לכיתה ח׳' }
    ],
    topics: [
      { grade: 9, topic: 4, coverage: 'partial' },
      { grade: 8, topic: 40, coverage: 'partial' }
    ],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/isosceles-proof/play'
  },
  {
    slug: 'math-literacy-modeling-grade9',
    title: 'משימות אוריינות — מודל מתמטי בהקשר מציאותי עם אליהו | נועם דורון',
    h1: 'משימות אוריינות — מודל מתמטי בהקשר מציאותי עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: בונים מודל מתמטי מסיטואציה ומסבירים מה הוא מלמד ומה גבולותיו.',
    short: 'בונים מודל מתמטי מסיטואציה ומסבירים מה הוא מלמד ומה גבולותיו.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🌍',
    links: [{ href: '/math-literacy-tasks-grade-9', label: 'משימות אוריינות — מודל מתמטי בהקשר מציאותי' }],
    topics: [{ grade: 9, topic: 52, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/math-literacy-modeling-grade9/play'
  },
  {
    slug: 'power-rules',
    title: 'חוקי חזקות עם אליהו | נועם דורון',
    h1: 'חוקי חזקות עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: בוחרים חוקי חזקות ושומרים על שקילות.',
    short: 'בוחרים חוקי חזקות ושומרים על שקילות.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '⚡',
    links: [{ href: '/exponent-rules-grade-9', label: 'חוקי חזקות' }],
    topics: [{ grade: 9, topic: 16, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/power-rules/play'
  },
  {
    slug: 'precalculus-functions-graphs-grade9',
    title: 'קדם אנליזה — מפונקציות לגרפים ובחזרה עם אליהו | נועם דורון',
    h1: 'קדם אנליזה — מפונקציות לגרפים ובחזרה עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: עוברים בין כלל, טבלת קלט־פלט וגרף של פונקציה.',
    short: 'עוברים בין כלל, טבלת קלט־פלט וגרף של פונקציה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '📈',
    links: [{ href: '/precalculus-functions-graphs-grade-9', label: 'קדם אנליזה — מפונקציות לגרפים ובחזרה' }],
    topics: [{ grade: 9, topic: 12, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/precalculus-functions-graphs-grade9/play'
  },
  {
    slug: 'probability-grade9',
    title: 'הסתברות עם אליהו | נועם דורון',
    h1: 'הסתברות עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: בונים מרחב מדגם ומחשבים הסתברות בלי לבלבל בין מאורע למשלים.',
    short: 'בונים מרחב מדגם ומחשבים הסתברות בלי לבלבל בין מאורע למשלים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🎲',
    links: [{ href: '/probability-grade-9', label: 'הסתברות' }],
    topics: [{ grade: 9, topic: 10, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/probability-grade9/play'
  },
  {
    slug: 'quadratic-inequalities-systems-grade9',
    title: 'אי־שוויונות ריבועיים ומערכות משוואות עם אליהו | נועם דורון',
    h1: 'אי־שוויונות ריבועיים ומערכות משוואות עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מזהים סימן של ביטוי ריבועי ומוצאים פתרונות משותפים למערכת.',
    short: 'מזהים סימן של ביטוי ריבועי ומוצאים פתרונות משותפים למערכת.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '↔️',
    links: [{ href: '/quadratic-inequalities-systems-grade-9', label: 'אי־שוויונות ריבועיים ומערכות משוואות' }],
    topics: [{ grade: 9, topic: 8, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/quadratic-inequalities-systems-grade9/play'
  },
  {
    slug: 'rational-equations-grade9',
    title: 'משוואות רציונליות עם אליהו | נועם דורון',
    h1: 'משוואות רציונליות עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מגדירים ערכים אסורים, פותרים משוואה רציונלית ובודקים פתרון בהצבה.',
    short: 'מגדירים ערכים אסורים, פותרים משוואה רציונלית ובודקים פתרון בהצבה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🧮',
    links: [{ href: '/rational-equations-grade-9', label: 'משוואות רציונליות' }],
    topics: [{ grade: 9, topic: 47, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/rational-equations-grade9/play'
  },
  {
    slug: 'reading-graphs-grade9',
    title: 'קריאת גרפים עם אליהו | נועם דורון',
    h1: 'קריאת גרפים עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: קוראים צירים, נקודות ומגמות ומבחינים בין ערך לקצב.',
    short: 'קוראים צירים, נקודות ומגמות ומבחינים בין ערך לקצב.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '📈',
    links: [{ href: '/reading-graphs-grade-9', label: 'קריאת גרפים' }],
    topics: [{ grade: 9, topic: 36, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/reading-graphs-grade9/play'
  },
  {
    slug: 'square-diff',
    title: 'הפרש ריבועים עם אליהו | נועם דורון',
    h1: 'הפרש ריבועים עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מזהים הפרש ריבועים ומפרקים לגורמים צמודים.',
    short: 'מזהים הפרש ריבועים ומפרקים לגורמים צמודים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🧩',
    links: [{ href: '/difference-of-squares-grade-9', label: 'הפרש ריבועים' }],
    topics: [{ grade: 9, topic: 45, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/square-diff/play'
  },
  {
    slug: 'square-roots-grade9',
    title: 'שורשים עם אליהו | נועם דורון',
    h1: 'שורשים עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: ממקמים שורשים בין ריבועים מושלמים ומפשטים רדיקלים.',
    short: 'ממקמים שורשים בין ריבועים מושלמים ומפשטים רדיקלים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '√',
    links: [
      { href: '/square-roots-grade-9', label: 'שורשים' },
      { href: '/square-root-grade-8', label: 'שורש ריבועי לכיתה ח׳' }
    ],
    topics: [
      { grade: 9, topic: 17, coverage: 'partial' },
      { grade: 8, topic: 10, coverage: 'partial' }
    ],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/square-roots-grade9/play'
  },
  {
    slug: 'word-problems-grade9',
    title: 'בעיות מילוליות עם אליהו | נועם דורון',
    h1: 'בעיות מילוליות עם אליהו',
    description: 'שיעור משחקי בכיתה ט׳: מתרגמים קשר מילולי למשוואה, פותרים ומפרשים תשובה עם יחידות.',
    short: 'מתרגמים קשר מילולי למשוואה, פותרים ומפרשים תשובה עם יחידות.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '🧩',
    links: [{ href: '/word-problems-grade-9', label: 'בעיות מילוליות' }],
    topics: [{ grade: 9, topic: 18, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/word-problems-grade9/play'
  },
  {
    slug: 'common-factor-grade9',
    title: 'גורם משותף — מוציאים עם אליהו | נועם דורון',
    h1: 'גורם משותף — מוציאים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: הוצאת גורם משותף מספרי ואלגברי, שימור כל איבר ובדיקת פתיחה בחוק הפילוג.',
    short: 'הוצאת גורם משותף מספרי ואלגברי, שימור כל איבר ובדיקת פתיחה בחוק הפילוג.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/common-factor-grade-9', label: 'פירוק לגורמים 1 — הוצאת גורם משותף — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 41, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/common-factor-grade9/play'
  },
  {
    slug: 'trinomial-identities-factorization-grade9',
    title: 'כפל מקוצר וטרינום — מפרקים עם אליהו | נועם דורון',
    h1: 'כפל מקוצר וטרינום — מפרקים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: זיהוי ריבוע דו־איבר, הפרש ריבועים וטרינום; בחירת מסלול פירוק והקשר סכום־מכפלה.',
    short: 'זיהוי ריבוע דו־איבר, הפרש ריבועים וטרינום; בחירת מסלול פירוק והקשר סכום־מכפלה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/factoring-identities-grade-9', label: 'פירוק לגורמים 2 — נוסחאות הכפל המקוצר וטרינום — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 42, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/trinomial-identities-factorization-grade9/play'
  },
  {
    slug: 'complete-factorization-equations-grade9',
    title: 'פירוק מלא — משוואות ושברים עם אליהו | נועם דורון',
    h1: 'פירוק מלא — משוואות ושברים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: סדרת פירוק של גורם משותף ואז נוסחה/טרינום; מכפלה אפס; צמצום אחרי פירוק עם תחום הגדרה.',
    short: 'סדרת פירוק של גורם משותף ואז נוסחה/טרינום; מכפלה אפס; צמצום אחרי פירוק עם תחום הגדרה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/complete-factoring-grade-9', label: 'פירוק לגורמים 3 — פירוק מלא, משוואות ושברים אלגבריים — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 43, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/complete-factorization-equations-grade9/play'
  },
  {
    slug: 'kite-properties-grade9',
    title: 'הדלתון — חוקרים עם אליהו | נועם דורון',
    h1: 'הדלתון — חוקרים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: זוגות צלעות סמוכות שוות, אלכסון ראשי, מאונכות אלכסונים, זוויות נגדיות מתאימות ושטח באמצעות האלכסונים.',
    short: 'זוגות צלעות סמוכות שוות, אלכסון ראשי, מאונכות אלכסונים, זוויות נגדיות מתאימות ושטח באמצעות האלכסונים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/kite-grade-9', label: 'דלתון — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 46, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/kite-properties-grade9/play'
  },
  {
    slug: 'same-side-interior-angles-grade9',
    title: 'זוויות חד־צדדיות עם אליהו | נועם דורון',
    h1: 'זוויות חד־צדדיות עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: חד־צדדיות פנימיות במקבילים סכומן 180 מעלות והמשפט ההפוך.',
    short: 'חד־צדדיות פנימיות במקבילים סכומן 180 מעלות והמשפט ההפוך.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/co-interior-angles-grade-9', label: 'זוויות חד־צדדיות בין ישרים מקבילים — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 51, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/same-side-interior-angles-grade9/play'
  },
  {
    slug: 'rectangle-properties-grade9',
    title: 'המלבן — מוכיחים עם אליהו | נועם דורון',
    h1: 'המלבן — מוכיחים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: זוויות ישרות, אלכסונים שווים וחוצים, הוכחת מקבילית שהיא מלבן, הבחנה בין שוויון אלכסונים בלבד לתנאי מספיק.',
    short: 'זוויות ישרות, אלכסונים שווים וחוצים, הוכחת מקבילית שהיא מלבן, הבחנה בין שוויון אלכסונים בלבד לתנאי מספיק.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/rectangle-grade-9', label: 'המלבן — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 11, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/rectangle-properties-grade9/play'
  },
  {
    slug: 'rhombus-properties-grade9',
    title: 'המעוין — מוכיחים עם אליהו | נועם דורון',
    h1: 'המעוין — מוכיחים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: צלעות שוות, אלכסונים מאונכים וחוצי זוויות, תנאים מספיקים במקבילית, הבחנה בין מעוין לריבוע.',
    short: 'צלעות שוות, אלכסונים מאונכים וחוצי זוויות, תנאים מספיקים במקבילית, הבחנה בין מעוין לריבוע.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/rhombus-grade-9', label: 'המעוין — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 13, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/rhombus-properties-grade9/play'
  },
  {
    slug: 'square-properties-grade9',
    title: 'הריבוע — מחברים תכונות עם אליהו | נועם דורון',
    h1: 'הריבוע — מחברים תכונות עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: ריבוע כמפגש מלבן ומעוין; תנאים מספיקים, אלכסונים שווים ומאונכים, הוכחה שאינה מבוססת על מראה.',
    short: 'ריבוע כמפגש מלבן ומעוין; תנאים מספיקים, אלכסונים שווים ומאונכים, הוכחה שאינה מבוססת על מראה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/square-grade-9', label: 'הריבוע — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 14, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/square-properties-grade9/play'
  },
  {
    slug: 'trapezoid-properties-grade9',
    title: 'הטרפז — בסיסים וזוויות עם אליהו | נועם דורון',
    h1: 'הטרפז — בסיסים וזוויות עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: זוג בסיסים מקבילים, זוויות סמוכות לשוק, טרפז שווה־שוקיים והאלכסונים, גובה ושטח.',
    short: 'זוג בסיסים מקבילים, זוויות סמוכות לשוק, טרפז שווה־שוקיים והאלכסונים, גובה ושטח.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/trapezoid-grade-9', label: 'הטרפז — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 39, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/trapezoid-properties-grade9/play'
  },
  {
    slug: 'aa-similarity-calculations-grade9',
    title: 'דמיון זווית־זווית עם אליהו | נועם דורון',
    h1: 'דמיון זווית־זווית עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: משפט ז.ז, סדר התאמת קודקודים, פרופורציות וחילוץ צלע, יחס היקפים ושטחים.',
    short: 'משפט ז.ז, סדר התאמת קודקודים, פרופורציות וחילוץ צלע, יחס היקפים ושטחים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/triangle-similarity-aa-grade-9', label: 'דמיון משולשים — משפט ז.ז וחישובים — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 40, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/aa-similarity-calculations-grade9/play'
  },
  {
    slug: 'bridge-to-highschool-grade9',
    title: 'גשר לחטיבה העליונה עם אליהו | נועם דורון',
    h1: 'גשר לחטיבה העליונה עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: תרגול אינטגרטיבי של מעבר מאלגברה בסיסית לאלגברה של תיכון: תחומי הגדרה, שתי דרכי פתרון ושילוב גרף ומשוואה.',
    short: 'תרגול אינטגרטיבי של מעבר מאלגברה בסיסית לאלגברה של תיכון: תחומי הגדרה, שתי דרכי פתרון ושילוב גרף ומשוואה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/transition-to-high-school-grade-9', label: 'מעבר לחטיבה העליונה — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 20, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/bridge-to-highschool-grade9/play'
  },
  {
    slug: 'special-triangles-review-grade9',
    title: 'משולשים מיוחדים — חוזרים עם אליהו | נועם דורון',
    h1: 'משולשים מיוחדים — חוזרים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: זיהוי מיון משולשים לפי צלעות וזוויות, סכום זוויות, נתון מול מסקנה.',
    short: 'זיהוי מיון משולשים לפי צלעות וזוויות, סכום זוויות, נתון מול מסקנה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/equilateral-triangle-grade-9', label: 'משולשים מיוחדים — חזרה מכיתה ז׳ — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 21, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/special-triangles-review-grade9/play'
  },
  {
    slug: 'equilateral-triangle-grade9',
    title: 'משולש שווה־צלעות עם אליהו | נועם דורון',
    h1: 'משולש שווה־צלעות עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: שלוש זוויות 60 מעלות; גובה שהוא תיכון וחוצה זווית, חישובי גובה ושטח.',
    short: 'שלוש זוויות 60 מעלות; גובה שהוא תיכון וחוצה זווית, חישובי גובה ושטח.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/equilateral-triangle-grade-9', label: 'משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳ — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 22, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/equilateral-triangle-grade9/play'
  },
  {
    slug: 'congruent-polygons-transformations-grade9',
    title: 'מצולעים חופפים וטרנספורמציות עם אליהו | נועם דורון',
    h1: 'מצולעים חופפים וטרנספורמציות עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: הזזה, סיבוב ושיקוף של מצולעים, התאמת קודקודים ושמירת אורכים וזוויות.',
    short: 'הזזה, סיבוב ושיקוף של מצולעים, התאמת קודקודים ושמירת אורכים וזוויות.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/congruent-polygons-transformations-grade-9', label: 'מצולעים חופפים וטרנספורמציות — לכיתה ט׳ — תרגול לכיתה ט׳' },
      { href: '/congruent-polygons-transformations-grade-7', label: 'מצולעים חופפים וטרנספורמציות לכיתה ז׳' }
    ],
    topics: [
      { grade: 9, topic: 23, coverage: 'partial' },
      { grade: 7, topic: 17, coverage: 'partial' }
    ],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/congruent-polygons-transformations-grade9/play'
  },
  {
    slug: 'pythagoras-introduction-grade9',
    title: 'פיתגורס — מזהים ניצבים ויתר עם אליהו | נועם דורון',
    h1: 'פיתגורס — מזהים ניצבים ויתר עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: היכרות וחישוב ישיר בלבד; סימון זווית ישרה, זיהוי היתר ופתרון ניצב לעומת יתר.',
    short: 'היכרות וחישוב ישיר בלבד; סימון זווית ישרה, זיהוי היתר ופתרון ניצב לעומת יתר.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/pythagoras-basics-grade-9', label: 'פיתגורס חלק 1 — היכרות וחישוב — לכיתה ט׳ — תרגול לכיתה ט׳' },
      { href: '/pythagorean-theorem-grade-8', label: 'משפט פיתגורס לכיתה ח׳' },
      { href: '/pythagorean-theorem-grade-7', label: 'פיתגורס חלק 1 לכיתה ז׳' }
    ],
    topics: [
      { grade: 9, topic: 24, coverage: 'partial' },
      { grade: 8, topic: 11, coverage: 'partial' },
      { grade: 7, topic: 42, coverage: 'partial' }
    ],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/pythagoras-introduction-grade9/play'
  },
  {
    slug: 'pythagoras-applications-grade9',
    title: 'פיתגורס — שימושים במציאות עם אליהו | נועם דורון',
    h1: 'פיתגורס — שימושים במציאות עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: אלכסון מלבן, סולם ומשולש סמוי; בניית משולש ישר־זווית מהקשר ולא שחזור הוכחת פיתגורס.',
    short: 'אלכסון מלבן, סולם ומשולש סמוי; בניית משולש ישר־זווית מהקשר ולא שחזור הוכחת פיתגורס.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/pythagoras-applications-grade-9', label: 'פיתגורס חלק 2 — שימושים — לכיתה ט׳ — תרגול לכיתה ט׳' },
      { href: '/pythagoras-applications-grade-7', label: 'פיתגורס חלק 2 — שימושים לכיתה ז׳' }
    ],
    topics: [
      { grade: 9, topic: 25, coverage: 'partial' },
      { grade: 7, topic: 43, coverage: 'partial' }
    ],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/pythagoras-applications-grade9/play'
  },
  {
    slug: 'rectangle-square-area-grade9',
    title: 'שטח מלבן וריבוע — מעמיקים עם אליהו | נועם דורון',
    h1: 'שטח מלבן וריבוע — מעמיקים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: חישובי שטח עם יחידות, מציאת צלע משטח, שינוי צלע ויחס שטחים, מסגרת או שטח חסר.',
    short: 'חישובי שטח עם יחידות, מציאת צלע משטח, שינוי צלע ויחס שטחים, מסגרת או שטח חסר.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/rectangle-square-area-grade-9', label: 'שטח מלבן וריבוע — העמקה — לכיתה ט׳ — תרגול לכיתה ט׳' },
      { href: '/rectangle-square-area-grade-7', label: 'שטח מלבן וריבוע לכיתה ז׳' }
    ],
    topics: [
      { grade: 9, topic: 26, coverage: 'partial' },
      { grade: 7, topic: 18, coverage: 'partial' }
    ],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/rectangle-square-area-grade9/play'
  },
  {
    slug: 'triangle-area-grade9',
    title: 'שטח משולש — בסיס וגובה עם אליהו | נועם דורון',
    h1: 'שטח משולש — בסיס וגובה עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: בחירת גובה מאונך לבסיס, גובה חיצוני במשולש קהה, חילוץ בסיס/גובה משטח, משולשים בעלי אותו שטח.',
    short: 'בחירת גובה מאונך לבסיס, גובה חיצוני במשולש קהה, חילוץ בסיס/גובה משטח, משולשים בעלי אותו שטח.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/triangle-area-grade-9', label: 'שטח משולש — העמקה — לכיתה ט׳ — תרגול לכיתה ט׳' },
      { href: '/triangle-area-grade-7', label: 'שטח משולש לכיתה ז׳' }
    ],
    topics: [
      { grade: 9, topic: 27, coverage: 'partial' },
      { grade: 7, topic: 19, coverage: 'partial' }
    ],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/triangle-area-grade9/play'
  },
  {
    slug: 'composite-polygons-area-grade9',
    title: 'שטחים של מצולעים מורכבים עם אליהו | נועם דורון',
    h1: 'שטחים של מצולעים מורכבים עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: פירוק מצולע למלבנים ומשולשים, חיסור חור, השלמה לשטח גדול, בדיקת יחידות.',
    short: 'פירוק מצולע למלבנים ומשולשים, חיסור חור, השלמה לשטח גדול, בדיקת יחידות.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/composite-polygons-area-grade-9', label: 'שטחים ב׳ חלק 2 — מצולעים מורכבים — לכיתה ט׳ — תרגול לכיתה ט׳' },
      { href: '/area-parallelogram-trapezoid-composite-grade-7', label: 'מצולעים מורכבים לכיתה ז׳' }
    ],
    topics: [
      { grade: 9, topic: 29, coverage: 'partial' },
      { grade: 7, topic: 46, coverage: 'partial' }
    ],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/composite-polygons-area-grade9/play'
  },
  {
    slug: 'triangular-prism-surface-grade9',
    title: 'שטח פנים של מנסרה משולשת עם אליהו | נועם דורון',
    h1: 'שטח פנים של מנסרה משולשת עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: פריסת שני בסיסים ושלוש פאות צד; שטח מעטפת היקף בסיס כפול גובה מנסרה, שטח פנים הכולל שני בסיסים.',
    short: 'פריסת שני בסיסים ושלוש פאות צד; שטח מעטפת היקף בסיס כפול גובה מנסרה, שטח פנים הכולל שני בסיסים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/triangular-prism-surface-area-grade-9', label: 'מנסרה משולשת חלק 2 — שטח פנים — לכיתה ט׳ — תרגול לכיתה ט׳' },
      { href: '/solids-box-cube-prism-grade-7', label: 'מנסרה משולשת — שטח פנים לכיתה ז׳' }
    ],
    topics: [
      { grade: 9, topic: 31, coverage: 'partial' },
      { grade: 7, topic: 48, coverage: 'partial' }
    ],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/triangular-prism-surface-grade9/play'
  },
  {
    slug: 'coordinate-plane-extension-grade9',
    title: 'מערכת הצירים — העמקה עם אליהו | נועם דורון',
    h1: 'מערכת הצירים — העמקה עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: נקודות ברביעים, קטעים מקבילים לצירים, סימטריה ושיקוף, שטח מצולע לפי קודקודים.',
    short: 'נקודות ברביעים, קטעים מקבילים לצירים, סימטריה ושיקוף, שטח מצולע לפי קודקודים.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/coordinate-plane-applications-grade-9', label: 'הרחבת מערכת הצירים חלק 2 — יישום והעמקה — לכיתה ט׳ — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 32, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/coordinate-plane-extension-grade9/play'
  },
  {
    slug: 'triangle-computational-geometry-grade9',
    title: 'גיאומטריה חישובית במשולש עם אליהו | נועם דורון',
    h1: 'גיאומטריה חישובית במשולש עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: מסלול חישוב משולב של זוויות, צלעות ושטח מנתונים, בדיקת אפשרות משולש.',
    short: 'מסלול חישוב משולב של זוויות, צלעות ושטח מנתונים, בדיקת אפשרות משולש.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/triangle-calculations-grade-9', label: 'גיאומטריה חישובית — משולש — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 33, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/triangle-computational-geometry-grade9/play'
  },
  {
    slug: 'numerical-denominator-equations-grade9',
    title: 'משוואות עם מכנה מספרי עם אליהו | נועם דורון',
    h1: 'משוואות עם מכנה מספרי עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: מכנה משותף מספרי, כפל של כל אגפי המשוואה, טיפול בסוגריים וסימנים ובדיקת הצבה.',
    short: 'מכנה משותף מספרי, כפל של כל אגפי המשוואה, טיפול בסוגריים וסימנים ובדיקת הצבה.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [
      { href: '/equations-numeric-denominator-grade-9', label: 'משוואות עם מכנה מספרי — תרגול לכיתה ט׳' },
      { href: '/equations-with-fractions-grade-8', label: 'משוואות עם מכנים מספריים לכיתה ח׳' }
    ],
    topics: [
      { grade: 9, topic: 49, coverage: 'partial' },
      { grade: 8, topic: 3, coverage: 'partial' }
    ],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/numerical-denominator-equations-grade9/play'
  },
  {
    slug: 'triangle-30-60-90-grade9',
    title: 'משולש 30–60–90 עם אליהו | נועם דורון',
    h1: 'משולש 30–60–90 עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: צלע מול 30 מעלות חצי היתר, ניצב ארוך פי שורש שלוש מהקצר, חילוץ יחסי צלעות, אין להניח את היחסים לכל משולש ישר־זווית.',
    short: 'צלע מול 30 מעלות חצי היתר, ניצב ארוך פי שורש שלוש מהקצר, חילוץ יחסי צלעות, אין להניח את היחסים לכל משולש ישר־זווית.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/triangle-30-60-90-grade-9', label: 'משולש ישר־זווית 30–60–90 — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 37, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/triangle-30-60-90-grade9/play'
  },
  {
    slug: 'sides-angles-relations-grade9',
    title: 'יחסי צלעות וזוויות עם אליהו | נועם דורון',
    h1: 'יחסי צלעות וזוויות עם אליהו',
    description: 'משחק לכיתה ט׳ עם אליהו: מול צלע ארוכה זווית גדולה ולהפך, אי־שוויון המשולש, בדיקת טענות אפשריות והשוואות ללא קביעת דמיון.',
    short: 'מול צלע ארוכה זווית גדולה ולהפך, אי־שוויון המשולש, בדיקת טענות אפשריות והשוואות ללא קביעת דמיון.',
    grade: 'כיתה ט׳',
    gradeOrder: 9,
    emoji: '∑',
    links: [{ href: '/triangle-sides-angles-grade-9', label: 'יחסי צלעות וזוויות — תרגול לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 38, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/sides-angles-relations-grade9/play'
  },
  {
    slug: 'prior-knowledge-diagnostic-grade8',
    title: 'אבחון כניסה לכיתה ח׳ עם אליהו | נועם דורון',
    h1: 'אבחון כניסה לכיתה ח׳ עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: ארבעה פריטי אבחון מכיתה ז׳ — סדר פעולות עם סימן, פילוג וכינוס, חיבור שברים וזוג סדור — ואחרי כל פריט תחנת תיקון קצרה.',
    short: 'ארבעה פריטי אבחון מכיתה ז׳, ואחרי כל אחד תחנת תיקון.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🧭',
    links: [{ href: '/prior-knowledge-diagnostic-grade-8', label: 'אבחון קדם־ידע לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 1, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/prior-knowledge-diagnostic-grade8/play'
  },
  {
    slug: 'scale-grade8',
    title: 'משחק קנה המידה עם אליהו | נועם דורון',
    h1: 'משחק קנה המידה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: קנה מידה כיחס בין תוכנית למציאות, מעבר בשני הכיוונים, יחידות תואמות והשפעת קנה המידה על שטח.',
    short: 'יחידות, כיוון המעבר ויחס תוכנית מול מציאות — במפה ובתוכנית חדר.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🗺️',
    links: [{ href: '/scale-grade-8', label: 'קנה מידה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 5, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/scale-grade8/play'
  },
  {
    slug: 'percent-representations-grade8',
    title: 'משחק שלישיות שקולות עם אליהו | נועם דורון',
    h1: 'משחק שלישיות שקולות עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: שקילות בין שבר, מספר עשרוני ואחוז, כולל אחוז שאינו שלם והבחנה בין ערך מדויק לקירוב.',
    short: 'שבר, עשרוני ואחוז — שלוש דרכים לאותו גודל.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔢',
    links: [{ href: '/percent-representations-grade-8', label: 'אחוזים — ייצוגים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 6, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/percent-representations-grade8/play'
  },
  {
    slug: 'percentage-problems-grade8',
    title: 'משחק בעיות האחוזים עם אליהו | נועם דורון',
    h1: 'משחק בעיות האחוזים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: זיהוי הנעלם בבעיית אחוזים, הקשר בין חלק, שלם ואחוז, חזרה למחיר המקורי וסדר הפעולות בהנחה ובקופון.',
    short: 'מי החלק, מי השלם ומה מחפשים — בעיות אחוזים משלושה כיוונים.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🏷️',
    links: [{ href: '/percentage-problems-grade-8', label: 'בעיות אחוזים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 7, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/percentage-problems-grade8/play'
  },
  {
    slug: 'successive-percent-changes-grade8',
    title: 'משחק השינויים העוקבים עם אליהו | נועם דורון',
    h1: 'משחק השינויים העוקבים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: רצף של שינויים באחוזים, מכפילים שמצטברים, מציאת ערך התחלתי ומציאת שינוי חסר ברצף.',
    short: 'שני שינויים ברצף אינם סכום האחוזים — בודקים עם מכפילים.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📈',
    links: [{ href: '/successive-percent-changes-grade-8', label: 'שינויים עוקבים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 9, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/successive-percent-changes-grade8/play'
  },
  {
    slug: 'advanced-pythagoras-grade8',
    title: 'משחק פיתגורס המורכב עם אליהו | נועם דורון',
    h1: 'משחק פיתגורס המורכב עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: שרשרת של שני יישומי פיתגורס, סימון הזווית הישרה, צלע מחושבת שהופכת לניצב, וחישוב ביניים עם בקרת ריבוע מול אורך.',
    short: 'צלע שחישבת במשולש אחד הופכת לנתון במשולש הבא.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📐',
    links: [{ href: '/advanced-pythagoras-grade-8', label: 'פיתגורס מורכב לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 12, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/advanced-pythagoras-grade8/play'
  },
  {
    slug: 'cylinder-volume-grade8',
    title: 'משחק נפח הגליל עם אליהו | נועם דורון',
    h1: 'משחק נפח הגליל עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: קריאת מידות הגליל, רדיוס מול קוטר, זיהוי הגובה המאונך, ובניית הנפח כשטח בסיס כפול גובה.',
    short: 'שטח בסיס כפול גובה — ולשים לב לרדיוס מול קוטר.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🛢️',
    links: [{ href: '/cylinder-volume-grade-8', label: 'נפח הגליל לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 14, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/cylinder-volume-grade8/play'
  },
  {
    slug: 'cone-grade8',
    title: 'משחק החרוט עם אליהו | נועם דורון',
    h1: 'משחק החרוט עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: זיהוי הגובה המאונך בחרוט, השוואה לגליל בעל אותו בסיס ואותו גובה, והשליש בנוסחת הנפח.',
    short: 'חרוט הוא שליש מגליל עם אותו בסיס ואותו גובה.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔺',
    links: [{ href: '/cone-grade-8', label: 'חרוט לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 15, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/cone-grade8/play'
  },
  {
    slug: 'column-pictogram-grade8',
    title: 'משחק העמודות והפיקטוגרמה עם אליהו | נועם דורון',
    h1: 'משחק העמודות והפיקטוגרמה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: בחירת קנה מידה לדיאגרמת עמודות, בניית פיקטוגרמה עם חצאי סמלים, וקריאת כמות מתוך מקרא.',
    short: 'כמה שווה סמל אחד, וכמה סמלים צריך לצייר.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📊',
    links: [{ href: '/bar-charts-pictograms-grade-8', label: 'עמודות ופיקטוגרמות לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 17, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/column-pictogram-grade8/play'
  },
  {
    slug: 'function-concept-grade8',
    title: 'משחק מושג הפונקציה עם אליהו | נועם דורון',
    h1: 'משחק מושג הפונקציה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: מהי פונקציה, זיהוי פונקציה בארבעה ייצוגים, ומי המשתנה התלוי ומי הבלתי תלוי.',
    short: 'לכל קלט בדיוק פלט אחד — בטבלה, בגרף, בחצים ובכלל.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔗',
    links: [{ href: '/function-concept-grade-8', label: 'מושג הפונקציה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 19, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/function-concept-grade8/play'
  },
  {
    slug: 'function-notation-grade8',
    title: 'משחק סימון הפונקציה עם אליהו | נועם דורון',
    h1: 'משחק סימון הפונקציה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: קריאת הסימון f(x), הצבת קלט בחריץ כולל קלט שלילי בסוגריים, מעבר מהפלט אל הקלט, ובדיקת טענה מול גרף וטבלה.',
    short: 'הסוגריים אומרות איזה קלט נכנס, לא כופלות באות f.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🪟',
    links: [{ href: '/function-notation-grade-8', label: 'סימון פונקציה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 20, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/function-notation-grade8/play'
  },
  {
    slug: 'function-representations-grade8',
    title: 'משחק שולחן הייצוגים עם אליהו | נועם דורון',
    h1: 'משחק שולחן הייצוגים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: התאמה בין תיאור מילולי, כלל, טבלה וגרף של אותה פונקציה, ניפוי ייצוג שאינו מתאים, והבדל בין נקודות בדידות לקו רציף.',
    short: 'אותה פונקציה בארבעה ייצוגים — מי מתאים למי.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔄',
    links: [{ href: '/function-representations-grade-8', label: 'מעבר בין ייצוגים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 21, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/function-representations-grade8/play'
  },
  {
    slug: 'data-range-grade8',
    title: 'משחק טווח הנתונים עם אליהו | נועם דורון',
    h1: 'משחק טווח הנתונים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: חישוב טווח כהפרש בין הגדול לקטן, השפעת ערך קיצוני, השוואת פיזור של שתי קבוצות בעלות אותו ממוצע, והשלמת נתון לפי טווח נתון.',
    short: 'הטווח מודד פיזור, לא מרכז.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📏',
    links: [{ href: '/data-range-grade-8', label: 'טווח הנתונים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 22, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/data-range-grade8/play'
  },
  {
    slug: 'choosing-measure-of-center-grade8',
    title: 'משחק בחירת המדד עם אליהו | נועם דורון',
    h1: 'משחק בחירת המדד עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: תיק מקרים שבו בוחרים ממוצע, חציון או שכיח לפי מטרת השאלה, ערך קיצוני בנתונים ונתונים שאינם מספריים.',
    short: 'לכל שאלה המדד שמתאים לה — וגם נימוק.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🧭',
    links: [{ href: '/choosing-measure-of-center-grade-8', label: 'בחירת מדד לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 25, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/choosing-measure-of-center-grade8/play'
  },
  {
    slug: 'data-literacy-grade8',
    title: 'משחק ביקורת הייצוג עם אליהו | נועם דורון',
    h1: 'משחק ביקורת הייצוג עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: ציר שאינו מתחיל באפס, השוואה הוגנת באחוזים, מדגם מייצג ומסקנה שאינה נובעת מהנתונים.',
    short: 'לפני שמסיקים — בודקים את הציר, את המדגם ואת ההשוואה.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔎',
    links: [{ href: '/data-literacy-grade-8', label: 'אוריינות נתונים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 26, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/data-literacy-grade8/play'
  },
  {
    slug: 'rate-of-change-grade8',
    title: 'משחק קצב ההשתנות עם אליהו | נועם דורון',
    h1: 'משחק קצב ההשתנות עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: קצב מתוך טבלה ומתוך גרף שבור, יחידות של הקצב, קצב עולה מול יורד, וקצב ממוצע על קטע שלם.',
    short: 'כמה משתנה הגודל בכל יחידת זמן — ובאילו יחידות.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '⏱️',
    links: [{ href: '/rate-of-change-grade-8', label: 'קצב השתנות לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 27, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/rate-of-change-grade8/play'
  },
  {
    slug: 'slope-line-through-origin-grade8',
    title: 'משחק הישר דרך הראשית עם אליהו | נועם דורון',
    h1: 'משחק הישר דרך הראשית עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: הישר y = mx כיחס ישר, מציאת m מנקודה אחת, טבלה שבה המנה קבועה, וקנה מידה שמשנה את מראה הישר אך לא את השיפוע.',
    short: 'ישר דרך הראשית: המנה בין y ל־x קבועה.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '⛰️',
    links: [{ href: '/slope-line-through-origin-grade-8', label: 'שיפוע וישר דרך הראשית לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 28, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/slope-line-through-origin-grade8/play'
  },
  {
    slug: 'axis-intercepts-grade8',
    title: 'משחק חיתוך הצירים עם אליהו | נועם דורון',
    h1: 'משחק חיתוך הצירים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: חישוב חיתוך עם ציר ה־y כשמציבים אפס ל־x, חיתוך עם ציר ה־x כשפותרים משוואה, אימות בנקודת בדיקה, ושטח המשולש שנוצר עם הצירים.',
    short: 'מציבים אפס פעם אחת לכל ציר — ומקבלים שתי נקודות.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔻',
    links: [{ href: '/axis-intercepts-grade-8', label: 'חיתוך צירים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 30, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/axis-intercepts-grade8/play'
  },
  {
    slug: 'equation-of-a-line-grade8',
    title: 'משחק משוואת הישר עם אליהו | נועם דורון',
    h1: 'משחק משוואת הישר עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: משוואה מנקודה ומשיפוע, משוואה משתי נקודות, בדיקה אם נקודה נמצאת על הישר, תיאור מילולי ותיקון פתרון של תלמיד.',
    short: 'שיפוע ונקודה אחת כבר קובעים את כל הישר.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '✏️',
    links: [{ href: '/equation-of-a-line-grade-8', label: 'משוואת ישר לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 31, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/equation-of-a-line-grade8/play'
  },
  {
    slug: 'lines-parallel-to-axes-grade8',
    title: 'משחק הישרים המקבילים לצירים עם אליהו | נועם דורון',
    h1: 'משחק הישרים המקבילים לצירים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: הישר x = a והישר y = b, זיהוי ישר לפי נקודות, צומת של ישר אופקי עם ישר משופע, ומתי ישר אינו פונקציה.',
    short: 'ישר אנכי או אופקי — איזה שיעור נשאר קבוע.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📍',
    links: [{ href: '/lines-parallel-to-axes-grade-8', label: 'ישרים מקבילים לצירים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 32, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/lines-parallel-to-axes-grade8/play'
  },
  {
    slug: 'motion-problems-grade8',
    title: 'משחק בעיות התנועה עם אליהו | נועם דורון',
    h1: 'משחק בעיות התנועה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: הקשר בין דרך, מהירות וזמן, המרת דקות לשעות, נסיעה זה לקראת זה מול אותו כיוון, וקריאת גרף מקום מול זמן.',
    short: 'דרך היא מהירות כפול זמן — ולשים לב ליחידות.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🚗',
    links: [{ href: '/motion-problems-grade-8', label: 'בעיות תנועה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 33, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/motion-problems-grade8/play'
  },
  {
    slug: 'midyear-diagnostic-grade8',
    title: 'משחק אבחון אמצע השנה עם אליהו | נועם דורון',
    h1: 'משחק אבחון אמצע השנה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: תחנות אבחון קצרות על אחוזים, משוואות, פונקציה קווית ונתונים, שבהן מאתרים את הטעות ומסבירים אותה.',
    short: 'מצאו את הטעות — ואז הסבירו מה היה נכון.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🩺',
    links: [{ href: '/midyear-diagnostic-grade-8', label: 'אבחון אמצע שנה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 34, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/midyear-diagnostic-grade8/play'
  },
  {
    slug: 'gap-bridging-review-grade8',
    title: 'משחק גשר הפערים עם אליהו | נועם דורון',
    h1: 'משחק גשר הפערים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: תחנות גישור על שברים, מספרים שליליים, יחס ופעולות חסרות, עם תרגול ממוקד לכל פער שמתגלה.',
    short: 'כל פער מקבל גשר קצר ותרגול ממוקד.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🌉',
    links: [{ href: '/gap-bridging-review-grade-8', label: 'גישור ותיקון פערים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 35, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/gap-bridging-review-grade8/play'
  },
  {
    slug: 'congruence-theorems-grade8',
    title: 'משחק משפטי החפיפה עם אליהו | נועם דורון',
    h1: 'משחק משפטי החפיפה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: בחירת משפט החפיפה המתאים, צ-ז-צ מול ז-צ-ז, מה אינו משפט חפיפה, והתאמת סדר הקודקודים בין שני משולשים.',
    short: 'איזה משפט חפיפה מתאים לנתונים שלפניכם.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📐',
    links: [{ href: '/congruence-theorems-grade-8', label: 'משפטי חפיפה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 37, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/congruence-theorems-grade8/play'
  },
  {
    slug: 'geometric-proof-grade8',
    title: 'משחק ההוכחה הגאומטרית עם אליהו | נועם דורון',
    h1: 'משחק ההוכחה הגאומטרית עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: נימוק לכל טענה, הבחנה בין נתון למסקנה, איתור צעד פגום בהוכחה, ואיסור הנחות מהשרטוט.',
    short: 'לכל טענה בהוכחה צריך נימוק — ולא השרטוט.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🧾',
    links: [{ href: '/geometric-proof-grade-8', label: 'הוכחה גאומטרית לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 38, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/geometric-proof-grade8/play'
  },
  {
    slug: 'exterior-angle-triangle-grade8',
    title: 'משחק הזווית החיצונית עם אליהו | נועם דורון',
    h1: 'משחק הזווית החיצונית עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: זווית חיצונית מול הפנימית הצמודה לה, חישוב בשני הכיוונים, משוואה עם נעלם, ומשולש קהה־זווית.',
    short: 'הזווית החיצונית שווה לסכום שתי הרחוקות ממנה.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📏',
    links: [{ href: '/exterior-angle-triangle-grade-8', label: 'זווית חיצונית לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 39, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/exterior-angle-triangle-grade8/play'
  },
  {
    slug: 'isosceles-triangle-proof-steps-grade8',
    title: 'משחק ההוכחה בשלבים עם אליהו | נועם דורון',
    h1: 'משחק ההוכחה בשלבים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: בניית הוכחה במשולש שווה־שוקיים שלב אחר שלב, נימוק לכל שלב, וסדר נכון של טענות עד המסקנה.',
    short: 'בונים הוכחה שלב אחר שלב, עם נימוק לכל שלב.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🪜',
    links: [{ href: '/isosceles-triangle-grade-8', label: 'הוכחה במשולש שווה־שוקיים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 41, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/isosceles-triangle-proof-steps-grade8/play'
  },
  {
    slug: 'triangle-median-grade8',
    title: 'משחק התיכון במשולש עם אליהו | נועם דורון',
    h1: 'משחק התיכון במשולש עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: תיכון לאמצע הצלע, ההבדל בין תיכון לגובה, שני משולשים בעלי שטח שווה והיקף שונה, ותחום האורך של התיכון.',
    short: 'תיכון חוצה צלע ומחלק את השטח לשניים שווים.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔗',
    links: [{ href: '/triangle-median-grade-8', label: 'התיכון במשולש לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 42, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/triangle-median-grade8/play'
  },
  {
    slug: 'triangle-similarity-proof-grade8',
    title: 'משחק הוכחת הדמיון עם אליהו | נועם דורון',
    h1: 'משחק הוכחת הדמיון עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: משפט הדמיון זווית־זווית, גזירת הזווית השלישית מסכום 180 מעלות, בניית הוכחה בשלבים, סדר הקודקודים המתאים ומתי אי אפשר לקבוע דמיון.',
    short: 'שני זוגות זוויות שוות — ודי בכך לדמיון.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔺',
    links: [{ href: '/triangle-similarity-proof-grade-8', label: 'הוכחת דמיון לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 44, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/triangle-similarity-proof-grade8/play'
  },
  {
    slug: 'similar-triangles-area-ratio-grade8',
    title: 'משחק יחס השטחים עם אליהו | נועם דורון',
    h1: 'משחק יחס השטחים עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: יחס הדמיון נותן יחס היקפים זהה ויחס שטחים בריבוע, מציאת שטח מתוך יחס, מציאת יחס הדמיון מתוך יחס שטחים, וההבדל בין הגדלת אורך להגדלת שטח.',
    short: 'אורך גדל פי k, שטח גדל פי k בריבוע.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📐',
    links: [{ href: '/similar-triangles-area-ratio-grade-8', label: 'יחס שטחים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 45, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/similar-triangles-area-ratio-grade8/play'
  },
  {
    slug: 'word-problems-choosing-unknowns-grade8',
    title: 'משחק בחירת הנעלם עם אליהו | נועם דורון',
    h1: 'משחק בחירת הנעלם עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: לבחור איזה גודל יסומן ב־x, לכתוב את שאר הגדלים כביטויים, לבנות משוואה מתוך הסיפור, לפתור ולבדוק שהתשובה הגיונית במציאות.',
    short: 'מי יהיה x — וכל השאר נכתב לפיו.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🏷️',
    links: [{ href: '/word-problems-choosing-unknowns-grade-8', label: 'בחירת נעלמים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 46, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/word-problems-choosing-unknowns-grade8/play'
  },
  {
    slug: 'systems-algebraic-solution-grade8',
    title: 'משחק פתרון מערכות עם אליהו | נועם דורון',
    h1: 'משחק פתרון מערכות עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: פתרון מערכת בשתי שיטות — הצבה וחיבור או חיסור, כפל משוואה כדי להשוות מקדמים, בדיקה בשתי המשוואות, וזיהוי מערכת בלי פתרון או עם אינסוף פתרונות.',
    short: 'מבודדים ומציבים, או מחברים ומבטלים.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🧮',
    links: [{ href: '/systems-algebraic-solution-grade-8', label: 'מערכות — פתרון אלגברי לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 48, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/systems-algebraic-solution-grade8/play'
  },
  {
    slug: 'systems-word-problems-grade8',
    title: 'משחק מידול המערכות עם אליהו | נועם דורון',
    h1: 'משחק מידול המערכות עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: סיפור עם שני נעלמים ושני תנאים, תרגום כל תנאי למשוואה, פתרון המערכת, בדיקה בשתי המשוואות ובסיפור ופירוש התשובה ביחידות.',
    short: 'שני נעלמים, שני תנאים, שתי משוואות.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🧩',
    links: [{ href: '/systems-word-problems-grade-8', label: 'מערכות — מידול לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 49, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/systems-word-problems-grade8/play'
  },
  {
    slug: 'probability-experiments-fairness-grade8',
    title: 'משחק הניסוי וההוגנות עם אליהו | נועם דורון',
    h1: 'משחק הניסוי וההוגנות עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: שכיחות יחסית בניסוי מול הסתברות תאורטית, ניסוי דו־שלבי עם החזרה ובלי החזרה, ובדיקה חישובית אם משחק הוגן לשני השחקנים.',
    short: 'ניסוי אחד אינו הוכחה — בודקים בחישוב.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🎲',
    links: [{ href: '/probability-experiments-fairness-grade-8', label: 'הסתברות — ניסוי והוגנות לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 51, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/probability-experiments-fairness-grade8/play'
  },
  {
    slug: 'graphical-inequalities-grade8',
    title: 'משחק האי־שוויון הגרפי עם אליהו | נועם דורון',
    h1: 'משחק האי־שוויון הגרפי עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: קריאת פתרון אי־שוויון מתוך גרף, מתי ישר אחד גבוה מהשני, סימון התחום על הציר, נקודת החיתוך כגבול, וההבדל בין גדול מ־ לבין גדול או שווה.',
    short: 'איפה הגרף למעלה — שם הפתרון.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📉',
    links: [{ href: '/graphical-inequalities-grade-8', label: 'אי־שוויון גרפי לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 53, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/graphical-inequalities-grade8/play'
  },
  {
    slug: 'pythagoras-in-space-grade8',
    title: 'משחק פיתגורס במרחב עם אליהו | נועם דורון',
    h1: 'משחק פיתגורס במרחב עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: בניית משולש ישר זווית בתוך תיבה, אלכסון פאה ואלכסון מרחבי, מציאת מקצוע חסר, וגובה חרוט מתוך רדיוס ויוצר.',
    short: 'אלכסון בתוך תיבה — פיתגורס פעמיים.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📦',
    links: [{ href: '/pythagoras-in-space-grade-8', label: 'פיתגורס במרחב לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 54, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/pythagoras-in-space-grade8/play'
  },
  {
    slug: 'integrated-geometry-grade8',
    title: 'משחק השילוב הגאומטרי עם אליהו | נועם דורון',
    h1: 'משחק השילוב הגאומטרי עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: שרשרת של משפטים בשאלה אחת — קריאת אורכים ממערכת צירים, פיתגורס, חפיפה או דמיון וחישוב שטח, עם בחירת הצעד הבא בכל שלב.',
    short: 'שאלה אחת, כמה משפטים בשרשרת.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🗺️',
    links: [{ href: '/coordinate-plane-grade-8', label: 'שילוב גאומטרי לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 55, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/integrated-geometry-grade8/play'
  },
  {
    slug: 'non-routine-problems-grade8',
    title: 'משחק הבעיות הלא שגרתיות עם אליהו | נועם דורון',
    h1: 'משחק הבעיות הלא שגרתיות עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: בחירת אסטרטגיה לבעיה לא מוכרת — ציור, טבלה, חיפוש חוקיות, פתרון מהסוף להתחלה וספירה מסודרת, כולל זיהוי נתון חסר או מיותר.',
    short: 'אין נוסחה מוכנה — בוחרים דרך.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '💡',
    links: [{ href: '/non-routine-problems-grade-8', label: 'בעיות לא שגרתיות לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 56, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/non-routine-problems-grade8/play'
  },
  {
    slug: 'investigation-generalization-grade8',
    title: 'משחק החקר וההכללה עם אליהו | נועם דורון',
    h1: 'משחק החקר וההכללה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: חקירת סדרה או תבנית גדלה, מעבר ממקרים בודדים לכלל כללי, בדיקת ההכללה על מקרה חדש והסבר למה הכלל עובד.',
    short: 'ממקרים בודדים לכלל שמתאים לכולם.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔍',
    links: [{ href: '/investigation-generalization-grade-8', label: 'חקר והכללה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 57, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/investigation-generalization-grade8/play'
  },
  {
    slug: 'summary-review-grade8',
    title: 'משחק החזרה המסכמת עם אליהו | נועם דורון',
    h1: 'משחק החזרה המסכמת עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: תחנות חזרה על חומר השנה — אלגברה, פונקציות, גאומטריה וניתוח נתונים, כל תחנה עם טעות אופיינית ומשוב מדויק.',
    short: 'ארבע תחנות שמרעננות את כל השנה.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🗂️',
    links: [{ href: '/summary-review-grade-8', label: 'חזרה מסכמת לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 58, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/summary-review-grade8/play'
  },
  {
    slug: 'summative-assessment-grade8',
    title: 'משחק ההערכה המסכמת עם אליהו | נועם דורון',
    h1: 'משחק ההערכה המסכמת עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: שאלות בסגנון מבחן מסכם מארבעה תחומים, קריאה נכונה של מה נדרש בשאלה, ניהול זמן ובדיקת התשובה לפני ההגשה.',
    short: 'מתאמנים לשאלות בסגנון מבחן.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📝',
    links: [{ href: '/summative-assessment-grade-8', label: 'הערכה מסכמת לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 59, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/summative-assessment-grade8/play'
  },
  {
    slug: 'end-of-year-diagnostic-grade8',
    title: 'משחק אבחון סוף השנה עם אליהו | נועם דורון',
    h1: 'משחק אבחון סוף השנה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: מפת תחנות שמאתרת היכן החומר יציב והיכן כדאי לחזור — חזקות, יחס, פונקציות וגאומטריה, עם המלצת המשך לכל תחנה.',
    short: 'בודקים איפה חזק ואיפה כדאי לחזור.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🧭',
    links: [{ href: '/end-of-year-diagnostic-grade-8', label: 'אבחון סוף שנה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 60, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/end-of-year-diagnostic-grade8/play'
  },
  {
    slug: 'interpolation-extrapolation-grade8',
    title: 'משחק האינטרפולציה והאקסטרפולציה עם אליהו | נועם דורון',
    h1: 'משחק האינטרפולציה והאקסטרפולציה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: הערכת ערך בתוך תחום הנתונים מול חיזוי מחוץ לו, קריאה מגרף וטבלה, ומתי חיזוי רחוק מדי מפסיק להיות הגיוני.',
    short: 'בתוך הנתונים בטוח, מחוץ להם מנחשים.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📈',
    links: [{ href: '/interpolation-extrapolation-grade-8', label: 'אינטרפולציה ואקסטרפולציה לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 61, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/interpolation-extrapolation-grade8/play'
  },
  {
    slug: 'circle-area-circumference-grade8',
    title: 'משחק המעגל והעיגול עם אליהו | נועם דורון',
    h1: 'משחק המעגל והעיגול עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: ההבדל בין מעגל לעיגול, היקף מול שטח, מעבר בין רדיוס לקוטר, חישוב רדיוס מתוך היקף או שטח, וחלקי עיגול.',
    short: 'היקף נמדד באורך, שטח ברדיוס בריבוע.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '⭕',
    links: [{ href: '/circle-area-circumference-grade-8', label: 'מעגל ועיגול לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 63, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/circle-area-circumference-grade8/play'
  },
  {
    slug: 'assessment-task-1-grade8',
    title: 'משחק משימת ההערכה עם אליהו | נועם דורון',
    h1: 'משחק משימת ההערכה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: תחנות הכנה למשימת הערכה — קריאת נתוני המשימה, יחס וקנה מידה, בניית משוואה מתוך הקשר, והצגת התשובה עם נימוק ויחידות.',
    short: 'מתכוננים למשימה בכמה סעיפים.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🎯',
    links: [{ href: '/assessment-task-1-grade-8', label: 'משימת הערכה 1 לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 64, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/assessment-task-1-grade8/play'
  },
  {
    slug: 'triangle-congruence-proofs-grade8',
    title: 'משחק ההוכחות בחפיפה עם אליהו | נועם דורון',
    h1: 'משחק ההוכחות בחפיפה עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: כתיבת הוכחת חפיפה שורה אחר שורה עם נימוק לכל שורה, בחירת זוגות מתאימים, והסקת שוויון צלעות או זוויות מתוך החפיפה.',
    short: 'לכל שורה בהוכחה צריך נימוק.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '✏️',
    links: [{ href: '/triangle-congruence-proofs-grade-8', label: 'הוכחות בחפיפת משולשים לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 65, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/triangle-congruence-proofs-grade8/play'
  },
  {
    slug: 'two-data-sources-grade8',
    title: 'משחק שני מקורות המידע עם אליהו | נועם דורון',
    h1: 'משחק שני מקורות המידע עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: השוואה בין שני מקורות שמציגים את אותם נתונים, איתור הבדל בסולם או בקבוצת הנבדקים, והכרעה איזה מקור עונה על השאלה.',
    short: 'שני גרפים, אותו נושא — ושתי תמונות.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📊',
    links: [{ href: '/two-data-sources-grade-8', label: 'שני מקורות מידע לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 66, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/two-data-sources-grade8/play'
  },
  {
    slug: 'data-collection-relative-frequency-grade8',
    title: 'משחק השכיחות היחסית עם אליהו | נועם דורון',
    h1: 'משחק השכיחות היחסית עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: איסוף נתונים וארגונם בטבלה, שכיחות מול שכיחות יחסית, מעבר לאחוזים, וקריאת מידע מטבלה ומדיאגרמה.',
    short: 'כמה פעמים, ומה החלק מתוך הכול.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '📋',
    links: [{ href: '/statistics-data-frequency-grade-8', label: 'סטטיסטיקה ושכיחות יחסית לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 67, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/data-collection-relative-frequency-grade8/play'
  },
  {
    slug: 'isometric-transformations-grade8',
    title: 'משחק הטרנספורמציות עם אליהו | נועם דורון',
    h1: 'משחק הטרנספורמציות עם אליהו',
    description: 'משחק לכיתה ח׳ עם אליהו: הזזה, שיקוף וסיבוב ששומרים על אורכים וזוויות, זיהוי הטרנספורמציה שמעבירה צורה לצורה חופפת, והקשר בין איזומטריה לחפיפה.',
    short: 'מזיזים, משקפים ומסובבים — והצורה נשמרת.',
    grade: 'כיתה ח׳',
    gradeOrder: 8,
    emoji: '🔄',
    links: [{ href: '/isometric-transformations-grade-8', label: 'טרנספורמציות איזומטריות לכיתה ח׳' }],
    topics: [{ grade: 8, topic: 68, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/isometric-transformations-grade8/play'
  },
  {
    slug: 'kav-hamisparim-erech-mochlat',
    title: 'משחק ישר המספרים והערך המוחלט עם אליהו | נועם דורון',
    h1: 'משחק ישר המספרים והערך המוחלט עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: ממקמים מספרים מכוונים על ישר המספרים, משווים ביניהם ומחשבים ערך מוחלט כמרחק מאפס. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'ממקמים מספרים מכוונים על הישר ומגלים מה מודד הערך המוחלט.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🧭',
    links: [{ href: '/number-line-absolute-value-grade-7', label: 'ציר המספרים וערך מוחלט לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 1, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/kav-hamisparim-erech-mochlat/play'
  },
  {
    slug: 'dividing-signed-numbers-grade7',
    title: 'משחק חילוק מספרים מכוונים עם אליהו | נועם דורון',
    h1: 'משחק חילוק מספרים מכוונים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מחלקים מספרים מכוונים, קובעים את סימן המנה לפי חוק הסימנים ובודקים כל תוצאה בכפל הפוך. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'קובעים את סימן המנה ובודקים כל תוצאה בכפל הפוך.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '➗',
    links: [{ href: '/dividing-signed-numbers-grade-7', label: 'חילוק מספרים מכוונים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 4, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/dividing-signed-numbers-grade7/play'
  },
  {
    slug: 'sidur-peulot',
    title: 'משחק סדר פעולות החשבון עם אליהו | נועם דורון',
    h1: 'משחק סדר פעולות החשבון עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מפרקים ביטוי במספרים מכוונים לפי סדר פעולות החשבון, כולל סוגריים וחזקות, ורואים איך כל שינוי בסדר משנה את התוצאה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מפרקים ביטוי לפי הסדר הנכון, עם סוגריים וחזקות במכוונים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔢',
    links: [{ href: '/order-of-operations-signed-numbers-grade-7', label: 'סדר פעולות במספרים מכוונים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 5, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/sidur-peulot/play'
  },
  {
    slug: 'powers-natural-exponent-grade7',
    title: 'משחק החזקות עם מעריך טבעי עם אליהו | נועם דורון',
    h1: 'משחק החזקות עם מעריך טבעי עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מפרקים חזקה לכפל חוזר, מבחינים בין בסיס למעריך ומגלים מתי חזקה של מספר שלילי יוצאת חיובית. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'בסיס, מעריך וסימן — כל חזקה מתפרקת לכפל חוזר.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '⚡',
    links: [{ href: '/powers-grade-7', label: 'חזקות עם מעריך טבעי לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 6, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/powers-natural-exponent-grade7/play'
  },
  {
    slug: 'shoresh-hatsela',
    title: 'משחק שורש הצלע עם אליהו | נועם דורון',
    h1: 'משחק שורש הצלע עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מבינים שורש ריבועי כצלע של ריבוע נתון, מעריכים שורשים בין שני שלמים ובודקים כל תשובה בהעלאה בריבוע. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'שורש ריבועי כצלע של ריבוע: מעריכים, מחשבים ובודקים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🟩',
    links: [{ href: '/square-root-grade-7', label: 'שורש ריבועי לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 7, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/shoresh-hatsela/play'
  },
  {
    slug: 'arba-harivim',
    title: 'משחק ארבעת הרביעים עם אליהו | נועם דורון',
    h1: 'משחק ארבעת הרביעים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מרחיבים את מערכת הצירים לארבעה רביעים, מסמנים נקודות עם קואורדינטות שליליות ומזהים לאיזה רביע שייכת כל נקודה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מסמנים נקודות בכל ארבעת הרביעים ומזהים סימני קואורדינטות.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🗺️',
    links: [{ href: '/coordinate-plane-four-quadrants-grade-7', label: 'ארבעת הרביעים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 9, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/arba-harivim/play'
  },
  {
    slug: 'coordinate-plane-applications-grade7',
    title: 'משחק המרחקים על מערכת הצירים עם אליהו | נועם דורון',
    h1: 'משחק המרחקים על מערכת הצירים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מחשבים מרחק בין נקודות על ישר אופקי ואנכי, בונים צורות על מערכת הצירים ומחשבים היקף ושטח. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מודדים מרחקים ומחשבים היקף ושטח של צורות על הצירים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '📐',
    links: [{ href: '/coordinate-plane-applications-grade-7', label: 'יישומים במערכת הצירים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 10, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/coordinate-plane-applications-grade7/play'
  },
  {
    slug: 'angles-review-grade7',
    title: 'משחק חזרת הזוויות עם אליהו | נועם דורון',
    h1: 'משחק חזרת הזוויות עם אליהו',
    description: 'משחק חזרה לכיתה ז׳ עם אליהו: עוברים בתחנות על מדידת זוויות, סיווגן, זוויות צמודות וקודקודיות וסכום זוויות, ומתקנים טעויות נפוצות. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'תחנת חזרה: מדידה, סוגי זוויות, צמודות וקודקודיות.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🧩',
    links: [{ href: '/angles-review-grade-7', label: 'זוויות — דף חזרה לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 13, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/angles-review-grade7/play'
  },
  {
    slug: 'meshulashim-meyuchadim-grade7',
    title: 'משחק המשולשים המיוחדים עם אליהו | נועם דורון',
    h1: 'משחק המשולשים המיוחדים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מסווגים משולשים לפי צלעות וזוויות, מזהים שווה־שוקיים וישר־זווית ומשתמשים בתכונות כדי למצוא זוויות חסרות. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'שווה־שוקיים, ישר־זווית ושווה־צלעות — מזהים לפי תכונות.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔺',
    links: [{ href: '/special-triangles-grade-7-new', label: 'משולשים מיוחדים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 15, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/meshulashim-meyuchadim-grade7/play'
  },
  {
    slug: 'equilateral-triangle-grade7',
    title: 'משחק המשולש שווה־הצלעות עם אליהו | נועם דורון',
    h1: 'משחק המשולש שווה־הצלעות עם אליהו',
    description: 'משחק העמקה לכיתה ז׳ עם אליהו: חוקרים משולש שווה־צלעות, מגלים ששלוש זוויותיו בנות שישים מעלות ובודקים את צירי הסימטריה והגובה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'שלוש צלעות שוות, שלוש זוויות שוות וסימטריה משולשת.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔻',
    links: [{ href: '/equilateral-triangle-grade-7', label: 'משולש שווה־צלעות לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 16, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/equilateral-triangle-grade7/play'
  },
  {
    slug: 'tevah-vekuviya-kz',
    title: 'משחק התיבה והקובייה עם אליהו | נועם דורון',
    h1: 'משחק התיבה והקובייה עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: בונים תיבה מקוביות יחידה, מחשבים נפח לפי אורך כפול רוחב כפול גובה ומוצאים שטח פנים מתוך הפריסה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'סופרים קוביות, בונים תיבה ומחשבים נפח ושטח פנים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '📦',
    links: [{ href: '/box-and-cube-grade-7', label: 'תיבה וקובייה לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 20, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/tevah-vekuviya-kz/play'
  },
  {
    slug: 'safa-algebrait-grade7',
    title: 'משחק השפה האלגברית עם אליהו | נועם דורון',
    h1: 'משחק השפה האלגברית עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מתרגמים סיפור למילים ולביטוי אלגברי, מבחינים בין משתנה לקבוע ובוחרים את הביטוי שמתאים למצב. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מתרגמים מילים לביטוי עם משתנה ובודקים מה כל אות מייצגת.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔤',
    links: [{ href: '/algebraic-language-grade-7', label: 'שפה אלגברית ומידול לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 22, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/safa-algebrait-grade7/play'
  },
  {
    slug: 'koreim-umasikim',
    title: 'משחק קוראים ומסיקים עם אליהו | נועם דורון',
    h1: 'משחק קוראים ומסיקים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: אוספים נתונים מסקר, קוראים טבלה ודיאגרמת עמודות ומבחינים בין מה שהנתונים מראים לבין מסקנה שלא נובעת מהם. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'אוספים נתונים מסקר, קוראים דיאגרמה ומסיקים מסקנה זהירה.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔍',
    links: [{ href: '/data-collection-reading-grade-7', label: 'איסוף וקריאת מידע לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 24, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/koreim-umasikim/play'
  },
  {
    slug: 'shchiut-yachasit',
    title: 'משחק החלק מתוך השלם עם אליהו | נועם דורון',
    h1: 'משחק החלק מתוך השלם עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מחשבים שכיחות יחסית כחלק מתוך השלם, ממירים לאחוזים ובודקים שסכום השכיחויות היחסיות שווה לאחד. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מחשבים שכיחות יחסית, עוברים לאחוזים ובודקים שהסכום שלם.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🥧',
    links: [{ href: '/relative-frequency-grade-7', label: 'שכיחות יחסית לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 26, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/shchiut-yachasit/play'
  },
  {
    slug: 'nisuyim-veyatzivut',
    title: 'משחק הניסויים והיציבות עם אליהו | נועם דורון',
    h1: 'משחק הניסויים והיציבות עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מריצים ניסויים חוזרים, עוקבים אחרי השכיחות היחסית ומגלים שהיא מתייצבת ככל שמספר הניסויים גדל. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'ככל שמרבים ניסויים השכיחות היחסית מתייצבת.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🎲',
    links: [{ href: '/relative-frequency-experiments-grade-7', label: 'ניסויים ויציבות לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 27, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/nisuyim-veyatzivut/play'
  },
  {
    slug: 'gorem-meshutaf-uminus',
    title: 'משחק הגורם המשותף והמינוס עם אליהו | נועם דורון',
    h1: 'משחק הגורם המשותף והמינוס עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מוציאים גורם משותף מביטוי אלגברי ומגלים מה קורה לכל איבר כשיש מינוס לפני הסוגריים. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מוציאים גורם משותף ושומרים על הסימן אחרי מינוס.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '➖',
    links: [{ href: '/algebraic-expressions-grade-7', label: 'גורם משותף ומינוס לפני סוגריים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 30, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/gorem-meshutaf-uminus/play'
  },
  {
    slug: 'nekudot-bagraf',
    title: 'משחק הנקודות על הגרף עם אליהו | נועם דורון',
    h1: 'משחק הנקודות על הגרף עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: הופכים טבלת ערכים לנקודות על גרף ברביע הראשון, מחברים ביניהן וקוראים מהגרף את הסיפור שמאחוריו. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מטבלה לנקודות ומנקודות לסיפור, ברביע הראשון.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '📈',
    links: [{ href: '/patterns-and-graphs-grade-7', label: 'נקודות על גרף לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 31, coverage: 'partial' }],
    theme: OCEAN,
    kind: 'engine',
    playPath: '/games/nekudot-bagraf/play'
  },
  {
    slug: 'bdikat-pitaron',
    title: 'משחק בודקים פתרון עם אליהו | נועם דורון',
    h1: 'משחק בודקים פתרון עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מציבים מספר במשוואה, מחשבים כל אגף בנפרד ומכריעים אם המספר הוא פתרון. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מציבים מספר במשוואה ובודקים אם שני האגפים שווים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '✅',
    links: [{ href: '/equation-solution-grade-7', label: 'מהו פתרון של משוואה לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 32, coverage: 'partial' }],
    theme: TEAL,
    kind: 'engine',
    playPath: '/games/bdikat-pitaron/play'
  },
  {
    slug: 'bdikat-hatzava-mishvaot',
    title: 'משחק ההצבה והשקילות עם אליהו | נועם דורון',
    h1: 'משחק ההצבה והשקילות עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מגלים אילו פעולות הופכות משוואה לשקולה, בודקים הצבה בשתי המשוואות ומזהים מתי הפתרון השתנה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'אותה פעולה בשני האגפים שומרת על הפתרון.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '⚖️',
    links: [{ href: '/equations-introduction-equivalence-grade-7', label: 'מבוא למשוואות ושקילות לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 33, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/bdikat-hatzava-mishvaot/play'
  },
  {
    slug: 'one-step-equations-grade7',
    title: 'משחק המשוואות החד־שלביות עם אליהו | נועם דורון',
    h1: 'משחק המשוואות החד־שלביות עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: פותרים משוואה בצעד אחד בעזרת הפעולה ההפוכה, בשני האגפים, ובודקים את הפתרון בהצבה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'פעולה הפוכה אחת פותרת: חיבור, חיסור, כפל או חילוק.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔑',
    links: [{ href: '/one-step-equations-grade-7', label: 'משוואות חד־שלביות לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 34, coverage: 'partial' }],
    theme: ROSE,
    kind: 'engine',
    playPath: '/games/one-step-equations-grade7/play'
  },
  {
    slug: 'simplify-then-solve-grade7',
    title: 'משחק מפשטים ואז פותרים עם אליהו | נועם דורון',
    h1: 'משחק מפשטים ואז פותרים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מכנסים איברים דומים באגף אחד, פותרים את המשוואה שנשארה ומגלים מה קורה כשהנעלם מתבטל. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'קודם מכנסים איברים דומים, ורק אז פותרים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🧮',
    links: [{ href: '/simplify-then-solve-grade-7', label: 'מפשטים ואז פותרים לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 36, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'engine',
    playPath: '/games/simplify-then-solve-grade7/play'
  },
  {
    slug: 'mishvaot-sograyim',
    title: 'משחק המשוואות עם הסוגריים עם אליהו | נועם דורון',
    h1: 'משחק המשוואות עם הסוגריים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: פותחים סוגריים במשוואה לפי חוק הפילוג, שומרים על שקילות בכל צעד ובודקים את הפתרון בהצבה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'פותחים סוגריים, שומרים על שקילות ובודקים את הפתרון.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🪄',
    links: [{ href: '/equations-parentheses-grade-7', label: 'סוגריים ושקילות לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 37, coverage: 'partial' }],
    theme: PLUM,
    kind: 'engine',
    playPath: '/games/mishvaot-sograyim/play'
  },
  {
    slug: 'shloshet-hayitsugim-shel-mishvaa',
    title: 'משחק שלושת הייצוגים עם אליהו | נועם דורון',
    h1: 'משחק שלושת הייצוגים עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: פוגשים את אותה משוואה בשלושה ייצוגים — סיפור במילים, מאזניים ופתרון סימבולי — ורואים שכולם מובילים לאותו פתרון. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'אותה משוואה בשלוש שפות: מילים, מאזניים וסימבולי.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🔁',
    links: [{ href: '/equation-representations-grade-7', label: 'שלושה ייצוגים לפתרון משוואה לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 40, coverage: 'partial' }],
    theme: CYAN,
    kind: 'engine',
    playPath: '/games/shloshet-hayitsugim-shel-mishvaa/play'
  },
  {
    slug: 'equations-word-problems-grade7',
    title: 'משחק השאלות המילוליות עם אליהו | נועם דורון',
    h1: 'משחק השאלות המילוליות עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: בוחרים מה יהיה הנעלם, מתרגמים סיפור למשוואה, פותרים ובודקים שהתשובה הגיונית בהקשר השאלה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'בוחרים נעלם, בונים משוואה מהסיפור ובודקים הגיון.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '📝',
    links: [{ href: '/equations-both-sides-word-problems-grade-7', label: 'שאלות מילוליות באמצעות משוואות לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 41, coverage: 'partial' }],
    theme: EMBER,
    kind: 'engine',
    playPath: '/games/equations-word-problems-grade7/play'
  },
  {
    slug: 'hekef-tzurot-murkavot',
    title: 'משחק היקף הצורות המורכבות עם אליהו | נועם דורון',
    h1: 'משחק היקף הצורות המורכבות עם אליהו',
    description: 'משחק לכיתה ז׳ עם אליהו: מודדים צלעות חסרות בצורה מורכבת, מחשבים היקף ומגיעים לביטוי אלגברי להיקף. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'מחשבים היקף של צורה מורכבת, גם עם משתנה.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🧵',
    links: [{ href: '/area-rectangle-perimeter-grade-7', label: 'חישובי היקף לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 44, coverage: 'partial' }],
    theme: FOREST,
    kind: 'engine',
    playPath: '/games/hekef-tzurot-murkavot/play'
  },
  {
    slug: 'annual-review-grade7',
    title: 'משחק החזרה השנתית עם אליהו | נועם דורון',
    h1: 'משחק החזרה השנתית עם אליהו',
    description: 'משחק חזרה שנתית לכיתה ז׳ עם אליהו: תחנות קצרות על מספרים מכוונים, ביטויים אלגבריים, משוואות, גיאומטריה וניתוח נתונים, עם תיקון טעויות נפוצות. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'חמש תחנות על כל השנה, מהמכוונים ועד הנתונים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🏁',
    links: [{ href: '/annual-review-grade-7', label: 'חזרה שנתית לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 49, coverage: 'partial' }],
    theme: SLATE,
    kind: 'engine',
    playPath: '/games/annual-review-grade7/play'
  },
  {
    slug: 'assessment-task-1-grade7',
    title: 'משחק משימת ההערכה לכיתה ז׳ עם אליהו | נועם דורון',
    h1: 'משחק משימת ההערכה לכיתה ז׳ עם אליהו',
    description: 'משחק משימת הערכה לכיתה ז׳ עם אליהו: משימה משולבת שבה קוראים נתון, בוחרים דרך פתרון, מחשבים ומסבירים את התשובה בלשון ברורה. משחקים בגרירה, בכפתורים או במקלדת.',
    short: 'משימה משולבת: קוראים, מתרגמים למשוואה ומסבירים.',
    grade: 'כיתה ז׳',
    gradeOrder: 7,
    emoji: '🎯',
    links: [{ href: '/assessment-task-1-grade-7', label: 'משימת הערכה 1 לכיתה ז׳' }],
    topics: [{ grade: 7, topic: 50, coverage: 'partial' }],
    theme: AMBER,
    kind: 'engine',
    playPath: '/games/assessment-task-1-grade7/play'
  },
];

/** The two hand-written games that already live on the site. */
export const LEGACY_GAMES: EliyahuGame[] = [
  {
    slug: 'kefel-mekutsar-2',
    title: 'משחק נוסחה כפל מקוצר שנייה | נועם דורון',
    h1: 'משחק נוסחאות הכפל המקוצר עם אליהו',
    description: 'שיעור קצר עם אליהו: מגלים למה (a + b)² = a² + 2ab + b².',
    short: 'הטעות הכי נפוצה באלגברה, מפורקת לריבועים.',
    grade: 'כיתות ח׳–ט׳',
    gradeOrder: 8,
    emoji: '🧩',
    links: [{ href: '/binomial-square-grade-9', label: 'נוסחאות כפל מקוצר לכיתה ט׳' }],
    topics: [{ grade: 9, topic: 44, coverage: 'partial' }],
    theme: TEAL,
    kind: 'legacy',
    playPath: '/games/kefel-mekutsar-2',
    badge: '(beta)'
  },
  {
    slug: 'eliyahu-pythagoras',
    title: 'משחק משפט פיתגורס עם אליהו | נועם דורון',
    h1: 'משחק משפט פיתגורס עם אליהו',
    description: 'שיעור קצר עם אליהו: מוכיחים בעיניים למה a² + b² = c² — ומייצרים שלשות פיתגורסיות.',
    short: 'ההוכחה הקלאסית, צעד אחר צעד, עם מכונת שלשות.',
    grade: 'כיתות ח׳–ט׳',
    gradeOrder: 8,
    emoji: '📐',
    links: [
      { href: '/pythagorean-theorem-grade-8', label: 'משפט פיתגורס לכיתה ח׳' },
      { href: '/pythagorean-theorem-grade-9', label: 'משפט פיתגורס לכיתה ט׳' }
    ],
    topics: [{ grade: 8, topic: 11, coverage: 'partial' }, { grade: 9, topic: 35, coverage: 'partial' }],
    theme: INDIGO,
    kind: 'legacy',
    playPath: '/games/eliyahu-pythagoras/play'
  }
];

/** Every game in the corner, ordered by the grade it opens. */
export const ALL_GAMES: EliyahuGame[] = [...ENGINE_GAMES, ...LEGACY_GAMES]
  .slice()
  .sort((a, b) => a.gradeOrder - b.gradeOrder || a.slug.localeCompare(b.slug));

export const GAMES_INDEX_PATH = '/teachers/games';
export const GAMES_INDEX_TITLE = 'פינת המשחקים של אליהו | נועם דורון';
export const GAMES_INDEX_H1 = 'פינת המשחקים של אליהו';
export const GAMES_INDEX_DESCRIPTION =
  'שיעורים קצרים ואינטראקטיביים עם אליהו במתמטיקה, בשפה ובתחומי דעת נוספים: לומדים בעיניים, בכפתורים ובמקלדת, מכיתה ג׳ ועד כיתה ט׳.';

/** Grade context is available only when the whole game belongs to middle school. */
export function middleSchoolGameGrade(game: EliyahuGame | undefined): number | undefined {
  if (!game || !isMiddleSchoolGrade(game.gradeOrder) || !game.topics.length ||
      !game.topics.every(topic => isMiddleSchoolGrade(topic.grade))) return undefined;
  return game.gradeOrder;
}

export function gamePath(game: EliyahuGame): string {
  return `/games/${game.slug}`;
}

/**
 * A short set of live games shown on /teachers, one or two from each
 * grade band the games corner already uses.
 */
export const TEACHER_PAGE_FEATURED_SLUGS = [
  'luach-hakefel',
  'shivrim-shkulim',
  'maznayim',
  'tzayid-hazaviyot',
  'eliyahu-pythagoras',
  'nuschat-hashorashim',
] as const;

export function teacherPageFeaturedBands(): { id: string; label: string; games: EliyahuGame[] }[] {
  const games = TEACHER_PAGE_FEATURED_SLUGS.map((slug) => {
    const game = ALL_GAMES.find((item) => item.slug === slug);
    if (!game) throw new Error(`Missing featured game ${slug}`);
    return game;
  });
  return [
    { id: 'grades-3-6', label: 'כיתות ג׳–ו׳', fits: (order: number) => order <= 6 },
    { id: 'grade-7', label: 'כיתה ז׳', fits: (order: number) => order === 7 },
    { id: 'grade-8', label: 'כיתה ח׳', fits: (order: number) => order === 8 },
    { id: 'grade-9', label: 'כיתה ט׳', fits: (order: number) => order >= 9 },
  ]
    .map((band) => ({ id: band.id, label: band.label, games: games.filter((game) => band.fits(game.gradeOrder)) }))
    .filter((band) => band.games.length > 0);
}

export function findEngineGame(slug: string): EliyahuGame | undefined {
  return ENGINE_GAMES.find((game) => game.slug === slug);
}

/** Engine slugs, used by the dynamic routes and by the sitemap. */
export const ENGINE_GAME_SLUGS: string[] = ENGINE_GAMES.map((game) => game.slug);
