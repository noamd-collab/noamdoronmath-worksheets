import type { CatalogV1 } from './types';
import { familyOf } from '../grades';

/**
 * The worksheets island only searches and links inside the open school family.
 * Shipping grades 7–9 (and the ramzi proof blobs) on a grade-1 page is what
 * made that HTML about 1.4 MB.
 */
export function catalogForWorksheetsClient(catalog: CatalogV1, grade: number): CatalogV1 {
  const family = new Set<number>(familyOf(grade));
  return {
    contractVersion: catalog.contractVersion,
    sourceOfTruth: catalog.sourceOfTruth,
    config: catalog.config,
    icons: catalog.icons,
    searchTerms: catalog.searchTerms,
    grades: catalog.grades.filter((entry) => family.has(entry.grade)),
    elementaryPrintTopics: catalog.elementaryPrintTopics?.filter((row) => family.has(row.grade)),
  };
}
