/**
 * Topic-page copy that still points at the old junior-high sheets.
 *
 * Noam, 25 Nov 2026: the old junior-high sheets came off the public lists
 * (studentFacingEditions). Much of the grade 7–9 landing copy was written while
 * they were listed, so it still says "alongside the existing pages", "in the
 * previous pages that open with Ramzi" or "the additional PDF files". On a page
 * that no longer lists those sheets, that copy sends a student to something
 * that is not there.
 *
 * This rewrites only those sentences, at render time, from what the page
 * really lists. The captured JSON stays as it is, so parity and the content
 * tests keep reading the original capture. When a page still lists the older
 * sheets, or is not a junior-high page, nothing changes.
 */
import type { CatalogEdition, CatalogV1 } from './catalog/types';
import { studentFacingEditions } from './catalog/editions';
import { partialHintCount } from './catalog/partialHints';
import { findCatalogTopic } from './topicWorksheetEditions';
import type { TopicPageContent, TopicPageFaqItem } from './topicPages';

export interface TopicEditionCopyFlags {
  /** The page still lists the older sheets (the legacy or reviewed base edition). */
  olderSheetsListed: boolean;
  /** Some sheet on the page opens with Ramzi or has a Ramzi hints button. */
  hintsListed: boolean;
  /** Some PDF-only sheet on the page has a Ramzi hints button. */
  pdfHintsListed: boolean;
}

/** Leaves every sentence as captured. */
export const UNCHANGED_COPY: TopicEditionCopyFlags = {
  olderSheetsListed: true,
  hintsListed: true,
  pdfHintsListed: true,
};

function viewerHints(edition: CatalogEdition): boolean {
  return !!(edition.routing.usesViewer && edition.routing.aiHintShown);
}

function partialHints(edition: CatalogEdition): boolean {
  return edition.levels.some((level) => partialHintCount(edition, level) > 0);
}

/** What the page's level buttons really offer, over every catalog topic it lists. */
export function topicEditionCopyFlags(
  catalog: CatalogV1,
  grade: number,
  topicIds: readonly (number | null | undefined)[],
): TopicEditionCopyFlags {
  if (grade < 7 || grade > 9) return UNCHANGED_COPY;
  let found = false;
  const flags = { olderSheetsListed: false, hintsListed: false, pdfHintsListed: false };
  for (const id of topicIds) {
    const topic = findCatalogTopic(catalog, grade, id);
    if (!topic) continue;
    found = true;
    for (const edition of studentFacingEditions(topic, grade)) {
      if (edition.editionId === 'legacy') flags.olderSheetsListed = true;
      const partial = partialHints(edition);
      if (viewerHints(edition) || partial) flags.hintsListed = true;
      if (partial && edition.publicationMode === 'pdf-only') flags.pdfHintsListed = true;
    }
  }
  // A page without a catalog topic keeps its copy: there is nothing to compare.
  return found ? flags : UNCHANGED_COPY;
}

/** "the existing / previous pages", "the previous edition(s)", "the other pages on this page", "both these pages and". */
const OLDER_SHEETS = /דפים (?:הקיימים|הקודמים)|בדפים האחרים בעמוד|גם דפי התרגול האלה וגם|מהדור(?:ה|ות) הקודמ(?:ת|ות)/;
/** Ramzi, the tutor, by name. "רמזים" (hints) is a different word. */
const RAMZI = /רמזי(?![\u05D0-\u05EA])/;
/** "the additional PDF files / edition / pages", which are now the only ones. */
const ADDITIONAL = /PDF הנוספ(?:ים|ת)|(?:ה|ב)(?:מהדורה|סדרה|חבילה) הנוספת|(?:ה|ב)דפים הנוספים/;

function mentionsOlderCopy(text: string, flags: TopicEditionCopyFlags): boolean {
  return OLDER_SHEETS.test(text) || ADDITIONAL.test(text) || (!flags.hintsListed && RAMZI.test(text));
}

/** One clause; null drops it. */
function presentClause(clause: string, flags: TopicEditionCopyFlags): string | null {
  let text = clause
    .replace(/(ה־PDF) הנוספ(?:ים|ת)/g, '$1')
    .replace(/(ה|ב)(מהדורה|סדרה|חבילה) הנוספת/g, '$1$2 הזאת')
    .replace(/(ה|ב)דפים הנוספים/g, '$1דפים האלה');
  // "Alongside the existing pages, X was added" -> "This page has X".
  text = text
    .replace(
      /^לצד הדפים הקיימים לתוכנית המצומצמת בכיתה ט׳ נוספה סדרת PDF לאותה תוכנית/,
      'בעמוד הזה יש סדרת PDF לתוכנית המצומצמת בכיתה ט׳',
    )
    .replace(/^לצד הדפים הקיימים נוספ(?:ו|ה) /, 'בעמוד הזה יש ')
    .replace(/^נוספה (סדרת PDF[^,]*), לצד הדפים הקיימים[^,]*$/, 'בעמוד הזה יש $1');
  if (flags.hintsListed) {
    // Hints are still on the page, from the sheets that remain.
    text = text
      .replace(
        /^גם (?:הדפים הקיימים|דפי התרגול האלה) וגם ((?:חבילת|סדרת|מהדורת) ה־PDF[^,]*?) נפתחים באתר עם רמזי/,
        '$1 נפתחת באתר עם רמזי',
      )
      .replace(
        /^בדפים הקיימים וב(סדרת ה־PDF) אפשר לקבל רמזים מרמזי כשפותחים אותם באתר/,
        'ב$1 אפשר לקבל רמזים מרמזי כשפותחים אותה באתר',
      )
      .replace(
        /^(?:גם )?בדפים הקודמים (?:וגם |ו)ב(סדר[הת][^,]*), שנפתחים באתר עם רמזי/,
        'ב$1, שנפתחת באתר עם רמזי',
      )
      .replace(/^בדף העבודה של המהדורה הקודמת, שנפתחת עם רמזי,/, 'בדפים שנפתחים עם רמזי')
      .replace(/^במהדורות הקודמות שנפתחות עם רמזי/, 'בדפים שנפתחים עם רמזי')
      .replace(/(?:גם )?בדפים הקודמים שנפתחים עם רמזי/g, 'בדפים שנפתחים עם רמזי');
  }
  if (OLDER_SHEETS.test(text)) return null;
  if (!flags.hintsListed && RAMZI.test(text)) return null;
  return text;
}

/**
 * Rewrites the sentences of one text. Text without such a sentence is
 * returned as it is, so numbers like 2.5 and math isolates are never touched.
 * An empty result means every sentence pointed at sheets the page lacks.
 */
export function presentEditionCopy(text: string, flags: TopicEditionCopyFlags): string {
  if (flags.olderSheetsListed || typeof text !== 'string' || !text || !mentionsOlderCopy(text, flags)) return text;
  const pieces = text.split(/(?<=[.?!])(\s+)/);
  const out: string[] = [];
  for (let i = 0; i < pieces.length; i += 2) {
    const sentence = pieces[i];
    const gap = pieces[i + 1] ?? '';
    if (!sentence) continue;
    if (!mentionsOlderCopy(sentence, flags)) {
      out.push(sentence, gap);
      continue;
    }
    const end = sentence.match(/[.?!]*$/)![0];
    const body = sentence.slice(0, sentence.length - end.length);
    const kept = body
      .split(/;\s*/)
      .map((clause) => presentClause(clause.trim(), flags))
      .filter((clause): clause is string => !!clause);
    if (kept.length) out.push(kept.join('; ') + end, gap);
  }
  return out.join('').trim();
}

const PDF_HINTS_ANSWER =
  'בחלק מהרמות יש רמזים: ליד רמה כזאת מופיע כפתור רמזי. קובצי ה־PDF עצמם מיועדים להורדה ולהדפסה, ויש בהם שאלות ותשובות סופיות.';

/** One FAQ pair; null drops it. */
export function presentFaqCopy(
  item: TopicPageFaqItem,
  flags: TopicEditionCopyFlags,
): TopicPageFaqItem | null {
  if (flags.olderSheetsListed || typeof item.question !== 'string' || typeof item.answer !== 'string') return item;
  const question = presentEditionCopy(item.question, flags);
  let answer = presentEditionCopy(item.answer, flags);
  // "Do the additional PDFs have hints? No." is wrong once those PDFs carry
  // the Ramzi hints button.
  if (flags.pdfHintsListed && /יש רמזים\?/.test(question) && /^\s*לא[.,]/.test(answer)) {
    answer = PDF_HINTS_ANSWER;
  }
  if (!question.trim() || !answer.trim()) return null;
  if (question === item.question && answer === item.answer) return item;
  return { ...item, question, answer };
}

function presentBlock<T extends { type: string }>(block: T, flags: TopicEditionCopyFlags): T | null {
  const loose = block as unknown as { type: string; text?: unknown; items?: unknown };
  if (loose.type === 'paragraph' && typeof loose.text === 'string') {
    const text = presentEditionCopy(loose.text, flags);
    if (!text.trim()) return null;
    return text === loose.text ? block : ({ ...block, text } as T);
  }
  if (loose.type === 'list' && Array.isArray(loose.items)) {
    const before = loose.items as string[];
    const items = before.map((item) => presentEditionCopy(item, flags)).filter((item) => item.trim());
    if (!items.length) return null;
    return items.every((item, i) => item === before[i]) && items.length === before.length
      ? block
      : ({ ...block, items } as T);
  }
  return block;
}

function presentJsonLd(node: unknown, flags: TopicEditionCopyFlags): unknown {
  if (Array.isArray(node)) {
    return node
      .map((child) => presentJsonLd(child, flags))
      .filter((child) => child !== null);
  }
  if (typeof node === 'string') return presentEditionCopy(node, flags);
  if (!node || typeof node !== 'object') return node;
  const record = node as Record<string, unknown>;
  if (record['@type'] === 'Question') {
    const accepted = record.acceptedAnswer as Record<string, unknown> | undefined;
    const pair = presentFaqCopy(
      { question: String(record.name ?? ''), answer: String(accepted?.text ?? '') },
      flags,
    );
    if (!pair) return null;
    return {
      ...record,
      name: pair.question,
      ...(accepted ? { acceptedAnswer: { ...accepted, text: pair.answer } } : {}),
    };
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) out[key] = presentJsonLd(value, flags);
  return out;
}

/** The page as rendered: same structure, with the out-of-date sentences rewritten. */
export function presentTopicEditionCopy(
  page: TopicPageContent,
  flags: TopicEditionCopyFlags,
): TopicPageContent {
  if (flags.olderSheetsListed) return page;
  const keep = <T,>(value: T | null): value is T => value !== null;
  return {
    ...page,
    intro: presentEditionCopy(page.intro, flags) || page.intro,
    sections: page.sections.map((section) => ({
      ...section,
      blocks: section.blocks.map((block) => presentBlock(block, flags)).filter(keep),
    })),
    bodyFlow: page.bodyFlow
      ? page.bodyFlow
          .map((item) =>
            item.type === 'paragraph' && item.role === 'intro'
              ? { ...item, text: presentEditionCopy(item.text, flags) || item.text }
              : presentBlock(item, flags),
          )
          .filter(keep)
      : page.bodyFlow,
    faq: (page.faq || []).map((item) => presentFaqCopy(item, flags)).filter(keep),
    faqGroups: page.faqGroups
      .map((group) => ({
        ...group,
        items: group.items.map((item) => presentFaqCopy(item, flags)).filter(keep),
      }))
      .filter((group) => group.items.length > 0),
    jsonLd: presentJsonLd(page.jsonLd, flags) as Record<string, unknown>,
  };
}
