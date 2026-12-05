import { matchesBaseCatalog, type BaseHintContext } from '../partialBaseHints';
import indexes from '../../data/partial-worksheet-hints.v1.json';
import sectionIndex from '../../data/ramzi-section-index.v1.json';
import type { CatalogEdition, CatalogLevel } from './types';

const byPdf: Record<string, { editionId: string; pdfSha256: string; items: number }> = indexes;
const chatByPdf: Record<string, { editionId: string; pdfSha256: string; sections: number }> = sectionIndex;

export function hasSectionChat(edition: CatalogEdition, level: CatalogLevel): boolean {
  const entry = chatByPdf[level.pdfId];
  if (!entry || edition.routing.usesViewer || entry.sections < 1 || entry.editionId !== edition.editionId) return false;
  // Pre-edition topics identify the immutable Wix file by its media id. The
  // reader also checks the downloaded bytes against the registered digest.
  return 'pdfSha256' in level ? entry.pdfSha256 === level.pdfSha256 : edition.editionId === 'legacy';
}

export function partialHintCount(edition: CatalogEdition, level: CatalogLevel, context?: BaseHintContext): number {
  const entry = byPdf[level.pdfId];
  if (!entry || edition.routing.usesViewer) return 0;
  if (edition.editionId === 'legacy' && context && matchesBaseCatalog(context,level,entry)) return entry.items;
  if (entry.editionId !== edition.editionId ||
      !('pdfSha256' in level) || entry.pdfSha256 !== level.pdfSha256) return 0;
  return entry.items;
}
