import bindings from '../data/partial-base-hint-bindings.v1.json';
import type { CatalogLevel, CatalogTopic } from './catalog/types';

type LevelBinding = { pdfId: string; pdfSha256: string; canonicalSourceSha256: string };
type Family = { editionId: string; levels: Record<string,LevelBinding> };
type PdfIdentity = { pdfId: string; editionId: string; level: string; pdfSha256: string };
export type BaseHintContext = { grade: number; topic: CatalogTopic };

const families: Record<string,Family> = bindings;
const byPdf = new Map(Object.values(families).flatMap(family =>
  Object.entries(family.levels).map(([level, bound]) =>
    [bound.pdfId, { ...bound, level, editionId: family.editionId }] as const)));

export function matchesHintSource(hints: PdfIdentity & {canonicalSourceSha256: string}, source: PdfIdentity): boolean {
  if (hints.pdfId !== source.pdfId || hints.level !== source.level || hints.pdfSha256 !== source.pdfSha256) return false;
  if (hints.editionId === source.editionId) return true;
  const bound = byPdf.get(source.pdfId);
  return source.editionId === 'legacy' && bound?.editionId === hints.editionId && bound.level === hints.level &&
    bound.pdfSha256 === hints.pdfSha256 && bound.canonicalSourceSha256 === hints.canonicalSourceSha256;
}

export function matchesBaseCatalog(context: BaseHintContext, level: CatalogLevel, entry: {editionId: string; pdfSha256: string}): boolean {
  const { grade, topic } = context;
  const family = families[grade + ':' + topic.id];
  if (!family || family.editionId !== entry.editionId || topic.reviewedBaseBinding ||
      topic.publicationMode !== 'pdf-only' || topic.routing.usesViewer || topic.levels.length !== 3 ||
      new Set(topic.levels.map(sibling => sibling.key)).size !== 3) return false;
  const bound = family.levels[level.key];
  return bound?.pdfId === level.pdfId && bound.pdfSha256 === entry.pdfSha256 &&
    topic.levels.every(sibling => family.levels[sibling.key]?.pdfId === sibling.pdfId);
}
