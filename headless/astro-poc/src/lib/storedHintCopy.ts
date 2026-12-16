import type { GradeHubContent } from './gradeHubs';
import type { TopicPageContent } from './topicPages';

// Keep the reviewed worksheet copy intact, including the original publication
// records. Apply the same wording to the page, its FAQ, and its structured data.
export function storedHintCopy(text: string): string {
  if (!text.includes('רמזי') && !text.includes('נועם AI')) return text;
  return text
    .replaceAll(', עם נועם AI שמסביר כל תרגיל צעד אחר צעד', '')
    .replaceAll('ובנועם AI לקבלת רמזים ומשוב', 'וברמזים השמורים ליד הסעיפים המסומנים')
    .replaceAll('בדפים המחוברים לנועם AI אפשר לקבל גם רמזים ומשוב', 'ליד הסעיפים המסומנים אפשר לקרוא רמזים שמורים')
    .replaceAll('איך משתמשים בכלי נועם AI?', 'איך קוראים רמז בדף העבודה?')
    .replaceAll('בזמן הצפייה בדף העבודה, תוכלו להפעיל את העוזר הדיגיטלי לקבלת הסברים, רמזים ופתרונות שלב אחר שלב.', 'פותחים דף עבודה עם רמזים ולוחצים על כפתור הרמז ליד הסעיף המסומן.')
    .replaceAll('ובנוסף ניתן להיעזר במורה הוירטואלי נועם AI להסברים מפורטים על כל נושא', 'ובסעיפים המסומנים אפשר לקרוא רמזים שמורים')
    .replaceAll('לתרגול בכיתה ובבית עם נועם AI', 'לתרגול בכיתה ובבית')
    .replaceAll(' זקוקים לרמז? פתחו את דף העבודה והיעזרו בנועם AI.', '')
    .replaceAll('רמזים מיידיים של נועם AI', 'רמזים שמורים')
    .replaceAll('רמזים של נועם AI', 'רמזים שמורים')
    .replaceAll('רמזים מנועם AI', 'רמזים שמורים')
    .replaceAll('רמז מנועם AI', 'רמז שמור')
    .replaceAll('רמזי נועם AI', 'רמזים שמורים')
    .replaceAll('״רמזי״', '״רמזים״')
    .replaceAll('לקבלת רמזים פותחים אחד מהדפים הקודמים שנפתחים עם רמזי', 'לקריאת רמז פותחים את דף העבודה ולוחצים על כפתור הרמז ליד הסעיף')
    .replaceAll('בדפים הקודמים אפשר להיעזר ברמזי', 'אפשר להיעזר ברמזים השמורים לצד הסעיפים המסומנים')
    .replaceAll('בדף העבודה של המהדורה הקודמת, שנפתחת עם רמזי,', 'בדף העבודה')
    .replaceAll('במהדורות הקודמות שנפתחות עם רמזי', 'בדפי העבודה באתר')
    .replace(/בדפים (?:הקודמים |האחרים בעמוד )?שנפתחים עם רמזי אפשר לקבל רמזים/g, 'הרמזים זמינים לצד הסעיפים המסומנים באתר')
    .replaceAll('בדפים הקודמים שנפתחים עם רמזי', 'בדפי העבודה באתר')
    .replaceAll('רמזים מרמזי כשפותחים', 'רמזים שמורים כשפותחים')
    .replaceAll('רמזי נותן רמזים', 'יש רמזים שמורים')
    .replace(/נפתחים באתר עם רמזי(?![א-ת])/g, 'נפתחים באתר')
    .replace(/נפתחת גם עם רמזי(?![א-ת])/g, 'נפתחת גם באתר')
    .replace(/עם רמזי(?![א-ת])/g, 'עם רמזים');
}

export function withStoredHintCopy<T extends GradeHubContent | TopicPageContent>(page: T): T {
  return JSON.parse(JSON.stringify(page, (_key, value) =>
    typeof value === 'string' ? storedHintCopy(value) : value));
}
