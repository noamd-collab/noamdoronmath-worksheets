import type { CatalogV1 } from './catalog/types';
import { correctedWorksheetPdfPath } from './worksheetPdfCorrections';
import { topicWorksheetEditionLinks } from './topicWorksheetEditions';

/** Use the same publicly visible edition and level buttons as the topic pages. */
export function buildStudentWorksheetRows(catalog: CatalogV1) {
  return catalog.grades.flatMap(({ grade, topics }) => topics.map(topic => {
    const back = `/worksheets?grade=${grade}&topic=${topic.id}`;
    const [edition] = topicWorksheetEditionLinks(catalog, grade, topic.id, back);
    const levels = (edition?.levels ?? []).map(({ key, label, href }) => {
      // The viewer's pdf parameter identifies the very file the student sees.
      const target = new URL(href, 'https://www.noamdoronmath.co.il');
      const pdf = target.pathname.endsWith('/worksheet-viewer-noam.html') && target.searchParams.get('pdf');
      const direct = pdf && /^[a-f0-9]{32}$/i.test(pdf)
        ? correctedWorksheetPdfPath(pdf) ?? `${catalog.config.pdfBase}${pdf}.pdf`
        : href;
      return { key, label, href: direct };
    });
    return {
      grade, topicId: topic.id, title: topic.title, levels,
      terms: [edition?.label, catalog.searchTerms?.[String(grade)]?.[String(topic.id)]].filter(Boolean).join(' '),
    };
  })).filter(row => row.levels.length);
}
