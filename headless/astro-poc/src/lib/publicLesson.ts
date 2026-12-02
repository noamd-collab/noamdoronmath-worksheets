/** The second binomial formula game retains its bookmarked route within the paid collection. */
import { LEGACY_GAMES, middleSchoolGameGrade } from './eliyahuGames';
import { canonicalUrl, SITE_CANONICAL_ORIGIN } from './siteSeo';

export const PUBLIC_LESSON_PATH = '/games/kefel-mekutsar-2';

export const PUBLIC_LESSON_TITLE = 'משחק נוסחה כפל מקוצר שנייה | נועם דורון';

export const PUBLIC_LESSON_DESCRIPTION =
  'שיעור קצר עם אליהו: מגלים למה (a + b)² = a² + 2ab + b².';

const LESSON_TITLE = 'ריבוע סכום — למה בדרך כלל אינו סכום הריבועים?';

export function publicLessonImageUrl(): string {
  return `${SITE_CANONICAL_ORIGIN}${PUBLIC_LESSON_PATH}/preview.png`;
}

export function renderPublicLesson(lessonHtml: string): string {
  const canonical = canonicalUrl(PUBLIC_LESSON_PATH);
  const image = publicLessonImageUrl();
  const withAccessibility = lessonHtml.includes('noam-accessibility.js')
    ? lessonHtml
    : lessonHtml.replace('</body>', '<script src="/noam-accessibility.js" defer></script>\n</body>');
  const grade = middleSchoolGameGrade(LEGACY_GAMES.find(game => game.playPath === PUBLIC_LESSON_PATH));
  const withCompanion = !grade || withAccessibility.includes('noam-site-companion.js')
    ? withAccessibility
    : withAccessibility.replace('</body>', '<script src="/noam-site-companion.js?v=20261130-middle-grades" data-noam-ai-grade="' + grade + '" defer></script>\n</body>');
  return withCompanion
    .replace(
      `<title>${LESSON_TITLE}</title>`,
      `<title>${PUBLIC_LESSON_TITLE}</title>\n<meta name="description" content="${PUBLIC_LESSON_DESCRIPTION}">\n<link rel="canonical" href="${canonical}">`
    )
    .replace(`property="og:title" content="${LESSON_TITLE}"`, `property="og:title" content="${PUBLIC_LESSON_TITLE}"`)
    .replaceAll('__OG_URL__', canonical)
    .replaceAll('__OG_IMAGE__', image);
}
