import type { CatalogEdition, CatalogTopic, CatalogV1 } from './catalog/types';
import { resolveEdition, studentFacingEditions, topicEditions, worksheetEditionNote } from './catalog/editions';
import { buildWorksheetHref } from './worksheetLinks';
import { partialHintCount } from './catalog/partialHints';

export interface TopicWorksheetEditionLinks {
  editionId: string;
  label: string;
  pdfOnly: boolean;
  note: string | null;
  levels: Array<{ key: string; label: string; href: string; partialHints?: { href: string; label: string } }>;
}

const printLevelLabels = { a: 'רמה א׳', b: 'רמה ב׳', c: 'מצוינות' } as const;
const editionsWithPlainRamziLabel = new Set([
  'ms-20261123-g8-inv-01-r1',
  'ms-20261123-g8-sum-01-r1',
  'ms-20261123-g8-sas-01-r1',
  'ms-20261123-g8-eyd-01-r1',
  'ms-20261123-g8-ast-01-r1',
]);

/** Reviewed elementary PDFs hosted alongside their topic landing pages. */
export function elementaryPrintEdition(catalog: CatalogV1, grade: number, topicId: number): TopicWorksheetEditionLinks | undefined {
  const row = catalog.elementaryPrintTopics?.find(row => row.grade === grade && row.topicId === topicId);
  if (!row) return;
  return {
    editionId: 'elementary-print-20261121',
    label: 'דפי עבודה חדשים',
    pdfOnly: true,
    note: null,
    levels: (Object.keys(printLevelLabels) as Array<keyof typeof printLevelLabels>)
      .filter(key => row.levels.includes(key))
      .map(key => ({
        key,
        label: printLevelLabels[key],
        href: `/worksheet-pdfs/elementary/${row.slug}/level-${key}.pdf`,
      })),
  };
}

/** The catalog topic behind a topic page's level buttons, or null when there is none. */
export function findCatalogTopic(
  catalog: CatalogV1,
  grade: number,
  topicId: number | null | undefined,
): CatalogTopic | null {
  if (topicId == null) return null;
  return catalog.grades.find(g => g.grade === grade)?.topics.find(t => t.id === topicId) || null;
}

/** Every published edition of a topic in page order: the selected edition first. */
export function topicEditionsSelectedFirst(topic: CatalogTopic): CatalogEdition[] {
  const selected = resolveEdition(topic);
  return [selected, ...topicEditions(topic).filter(e => e.editionId !== selected.editionId)];
}

/** Keep the selected edition first while exposing every published addition. */
export function topicWorksheetEditionLinks(
  catalog: CatalogV1,
  grade: number,
  topicId: number | null | undefined,
  backPath: string,
): TopicWorksheetEditionLinks[] {
  const topic = findCatalogTopic(catalog, grade, topicId);
  if (!topic) return [];
  const editions = studentFacingEditions(topic, grade).map(edition => ({
    editionId: edition.editionId,
    label: edition.label,
    pdfOnly: edition.publicationMode === 'pdf-only',
    note: worksheetEditionNote(edition),
    levels: edition.levels.map(level => {
      const link = { key: level.key, label: level.label, href: buildWorksheetHref({
        catalog, grade, topic, levelKey: level.key, editionId: edition.editionId, backPath,
      }) };
      const count = partialHintCount(edition, level);
      if (!count) return link;
      let label = 'רמזי';
      if (!editionsWithPlainRamziLabel.has(edition.editionId)) {
        label = count === 1 ? 'רמזי לסעיף אחד' : 'רמזי ל־' + count + ' סעיפים';
      }
      return { ...link, partialHints: {
        href: '/ramzi-partial?pdf=' + level.pdfId,
        label,
      } };
    }),
  }));
  const print = elementaryPrintEdition(catalog, grade, topic.id);
  return print ? [print, ...editions] : editions;
}
