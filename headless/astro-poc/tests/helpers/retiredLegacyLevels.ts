import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CatalogLevel, CatalogTopic, CatalogV1 } from '../../src/lib/catalog/types';

type RetiredRow = {
  grade: number;
  topicId: number;
  levels: CatalogLevel[];
  siblingPdfQuery: Record<string, string>;
};

const rows = JSON.parse(readFileSync(new URL('../fixtures/retired-legacy-levels.json', import.meta.url), 'utf8')) as RetiredRow[];
const byTopic = new Map(rows.map(row => [`${row.grade}:${row.topicId}`, row]));

export function retiredLegacyRow(grade: number, topicId: number): RetiredRow | undefined {
  return byTopic.get(`${grade}:${topicId}`);
}

/** Copy the removed legacy rows onto a clone, and only when that array is empty. */
export function withRetiredLegacyLevels<T extends { levels: CatalogLevel[]; routing?: { siblingPdfQuery?: Record<string, string> } }>(
  grade: number,
  topicId: number,
  topic: T,
): T {
  if (topic.levels.length) return topic;
  const row = retiredLegacyRow(grade, topicId);
  if (!row) return topic;
  topic.levels = structuredClone(row.levels);
  if (topic.routing) topic.routing.siblingPdfQuery = structuredClone(row.siblingPdfQuery);
  return topic;
}

/** Legacy levels when they still name a PDF; otherwise the current edition. */
export function pdfLevels(topic: CatalogTopic): CatalogLevel[] {
  if (topic.levels.some(level => level.pdfId)) return topic.levels;
  const editions = [
    ...(topic.editions || []),
    ...(topic.reviewedBaseBinding ? [topic.reviewedBaseBinding] : []),
  ];
  const current = editions.find(edition => edition.editionId === topic.defaultEditionId && edition.levels.some(level => level.pdfId))
    || editions.find(edition => edition.levels.some(level => level.pdfId));
  return current?.levels.filter(level => level.pdfId) || [];
}

export function findPdfLevel(topic: CatalogTopic, pdfId: string): { level: CatalogLevel; editionId?: string } | undefined {
  const legacy = topic.levels.find(level => level.pdfId === pdfId);
  if (legacy) return { level: legacy };
  for (const edition of topic.editions || []) {
    const level = edition.levels.find(item => item.pdfId === pdfId);
    if (level) return { level, editionId: edition.editionId };
  }
  const binding = topic.reviewedBaseBinding;
  const bound = binding?.levels.find(level => level.pdfId === pdfId);
  if (bound) return { level: bound, editionId: binding.editionId };
  return undefined;
}

export function currentEditionLevel(topic: CatalogTopic, key: string): { level: CatalogLevel; editionId: string } | undefined {
  const editions = [
    ...(topic.editions || []),
    ...(topic.reviewedBaseBinding ? [topic.reviewedBaseBinding] : []),
  ];
  const current = editions.find(edition => edition.editionId === topic.defaultEditionId && edition.levels.some(level => level.key === key && level.pdfId))
    || editions.find(edition => edition.levels.some(level => level.key === key && level.pdfId));
  const level = current?.levels.find(item => item.key === key && item.pdfId);
  if (!current || !level) return undefined;
  return { level, editionId: current.editionId };
}

/** A viewer or PDF level that still exists, preferring legacy rows that were not retired. */
export function routedSheet(topic: CatalogTopic, key?: string): { level: CatalogLevel; editionId?: string } | undefined {
  const legacy = topic.levels.find(level => level.pdfId && (!key || level.key === key));
  if (legacy) return { level: legacy };
  for (const edition of topic.editions || []) {
    const level = edition.levels.find(item => item.pdfId && (!key || item.key === key));
    if (level) return { level, editionId: edition.editionId };
  }
  return undefined;
}

export function topicWithRoutedSheet(catalog: CatalogV1, grade: number, viewer: boolean): { topic: CatalogTopic; level: CatalogLevel; editionId?: string } | undefined {
  const entry = catalog.grades.find(item => item.grade === grade);
  if (!entry) return undefined;
  if (!viewer) {
    for (const topic of entry.topics) {
      const legacy = topic.levels.find(level => level.pdfId);
      if (legacy) return { topic, level: legacy };
    }
    return undefined;
  }
  for (const topic of entry.topics) {
    if (!topic.routing.usesViewer) continue;
    const legacy = topic.levels.find(level => level.pdfId);
    if (legacy) return { topic, level: legacy };
  }
  for (const topic of entry.topics) {
    for (const edition of topic.editions || []) {
      if (!edition.routing.usesViewer) continue;
      const level = edition.levels.find(item => item.pdfId);
      if (level) return { topic, level, editionId: edition.editionId };
    }
  }
  return undefined;
}

/** Historical manifest still names the topic after its noamTopicId was cleared. */
export function topicFromManifest(catalog: CatalogV1, grade: number, packageId: string, mediaId: string, root: string): CatalogTopic | undefined {
  const entry = catalog.grades.find(item => item.grade === grade);
  const named = entry?.topics.find(topic => topic.noamTopicId === packageId);
  if (named) return named;
  const file = join(root, 'public/noam-ai/manifests', mediaId + '.json');
  if (!existsSync(file)) return undefined;
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as { topicId?: number };
  return entry?.topics.find(topic => topic.id === manifest.topicId);
}
