import { isPdfOnlyTopic } from '../../../../scripts/lib/base-worksheet-publication.mjs';

/**
 * Shared by the teacher catalog generator and the landing picker. Downloadable
 * junior editions become selectable only after every level has a question bank.
 * Without a complete replacement the existing teacher source stays available.
 *
 * @param {import('./catalog/types').CatalogTopic} topic
 * @param {number} grade
 * @param {ReadonlySet<string>} [measuredIds]
 * @returns {{ id: string, label: string, levels: import('./catalog/types').CatalogLevel[], edition?: import('./catalog/types').CatalogEdition }[]}
 */
export function teacherSources(topic, grade, measuredIds) {
  const editions = (topic.editions || []).filter(edition => {
    if (edition.status !== 'published') return false;
    if (edition.publicationMode !== 'pdf-only') return true;
    if (grade < 7 || grade > 9 || !measuredIds) return false;
    return edition.levels.length > 0 && edition.levels.every(level => measuredIds.has(level.pdfId));
  });
  const replaced = editions.some(edition => edition.publicationMode === 'pdf-only');
  return [
    ...(!replaced && !isPdfOnlyTopic(topic) && topic.levels.length
      ? [{ id: 'legacy', label: 'דפים קודמים', levels: topic.levels }] : []),
    ...editions.map(edition => ({ id: edition.editionId, label: edition.label, levels: edition.levels, edition })),
  ];
}
