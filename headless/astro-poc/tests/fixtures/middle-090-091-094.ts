import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isolateMathRuns } from '../../src/lib/mathDirection';
import { beforeGrade9SpecialTrianglesReview } from '../helpers/beforeGrade9SpecialTrianglesReview';
import { catalogBeforePdfCorrections, registryBeforePdfCorrections } from './pdf-corrections';
import reviewed from '../../../../docs/middle-090-091-094-pdf-20261121.json';

import seven from '../../../../docs/middle-b18-seven-pdf-20261122.json';

import three from '../../../../docs/middle-077-078-079-pdf-20261122.json';

import renew from '../../../../docs/middle-reviewed-packages-050-076-20261122.json';

import nextRenew from '../../../../docs/middle-renewal-wave2-20261122.json';

import thirdRenew from '../../../../docs/middle-renewal-wave3-20261122.json';

import fourthRenew from '../../../../docs/middle-renewal-wave4-20261122.json';

import fifthRenew from '../../../../docs/middle-renewal-wave5-20261122.json';

import sixthRenew from '../../../../docs/middle-renewal-wave6-20261122.json';

import seventhRenew from '../../../../docs/middle-renewal-wave7-20261122.json';

import eighthRenew from '../../../../docs/middle-renewal-wave8-20261122.json';

import finalRenew from '../../../../docs/middle-renewal-final-20261123.json';

import scaleFeedback from '../../../../docs/middle-scale-feedback-20261124.json';
export { finalRenew, reviewed, seven, three, renew, nextRenew, thirdRenew, fourthRenew, fifthRenew, sixthRenew, seventhRenew, eighthRenew };
const releases = [finalRenew, eighthRenew, seventhRenew, sixthRenew, fifthRenew, fourthRenew, thirdRenew, nextRenew, renew, three, seven, reviewed];
const allPackages = [...reviewed.packages, ...seven.packages, ...three.packages, ...renew.packages, ...nextRenew.packages, ...thirdRenew.packages, ...fourthRenew.packages, ...fifthRenew.packages, ...sixthRenew.packages, ...seventhRenew.packages, ...eighthRenew.packages, ...finalRenew.packages];
export const renewalIds = allPackages.map(item => item.edition.editionId);
// The SSR loader normalizes property insertion order without changing data.
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value, (_key, item) => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
  return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
})).digest('hex');
const strip = (text: string) => text.replace(/[⁦-⁩]/g, '');
// Noam, 16 Dec 2026: the 423 retired junior PDFs are gone from the catalog.
// A correction that only renamed one of those ids has no legacy row left.
const retiredWorksheetIds = new Set<string>(Object.keys(JSON.parse(readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../src/data/retired-junior-worksheet-redirects.json'),
  'utf8',
))));
assert.equal(retiredWorksheetIds.size, 423);
// Legacy rows removed from the live catalog on 16 Dec 2026. The reversal clone
// puts them back so the recorded topic hashes still match. Every pdf here is
// one of the 423 retired ids; a current sheet is never restored.
const retiredLegacyLevels = JSON.parse(readFileSync(new URL('./retired-legacy-levels.json', import.meta.url), 'utf8')) as Array<{
  grade: number; topicId: number; levels: Array<{ pdfId: string }>; siblingPdfQuery: Record<string, string>;
}>;
assert.equal(retiredLegacyLevels.length, 158);

function restoreRetiredLegacy(catalog: any) {
  for (const row of retiredLegacyLevels) {
    const topic = catalog.grades.find((g: any) => g.grade === row.grade)?.topics.find((t: any) => t.id === row.topicId);
    assert.ok(topic, `retired legacy ${row.grade}:${row.topicId}`);
    // A second reversal already put these rows back. Leave a non-empty array
    // alone: overwriting it would hide a substituted pdf id, and the topic
    // hash still rejects that substitution.
    if (topic.levels.length) continue;
    for (const level of row.levels) assert.ok(retiredWorksheetIds.has(level.pdfId), level.pdfId);
    for (const id of Object.values(row.siblingPdfQuery)) assert.ok(retiredWorksheetIds.has(id), id);
    topic.levels = structuredClone(row.levels);
    topic.routing.siblingPdfQuery = structuredClone(row.siblingPdfQuery);
  }
}

function valueAt(root: any, path: Array<string | number>) {
  let node = root;
  for (const key of path) {
    if (node == null) return undefined;
    node = node[key];
  }
  return node;
}

/** Recover the catalog before the November 21–23 PDF editions, while checking each exact overlay. */
export function beforeNovember21Catalog<T>(catalog: T): T {
  return catalogBeforePackages(beforeGrade9SpecialTrianglesReview(catalog), allPackages);
}

export function catalogBeforePackages<T>(catalog: T, packages: typeof allPackages): T {
  const result: any = catalogBeforeCorrections(catalog);
  for (const item of [...packages].reverse()) {
    const topic = result.grades.find((g: any) => g.grade === item.grade)?.topics.find((t: any) => t.id === item.topicId);
    assert.ok(topic, item.slug);
    const priorIds = 'priorEditionIds' in item && Array.isArray(item.priorEditionIds) ? item.priorEditionIds : [];
    assert.deepEqual(topic.editions?.map((e: any) => e.editionId), [...priorIds, item.edition.editionId], item.slug);
    assert.equal(digest(topic.editions.pop()), item.generatedEditionSha256, item.slug);
    if (!topic.editions.length) {
      delete topic.editions;
      delete topic.defaultEditionId;
    }
    assert.equal(digest(topic), item.priorTopicSha256, item.slug);
  }
  return result;
}

type RegistryEdition = { editionId: string };

/** Reverse only the named release block and verify every entry, position and order. */
export function registryBeforeRelease<T>(registry: T, expected: RegistryEdition[]): T {
  const result: any = registryBeforePdfCorrections(registry);
  const index = result.editions.findIndex((edition: RegistryEdition) => edition.editionId === expected[0].editionId);
  assert.ok(index >= 0, expected[0].editionId);
  assert.deepEqual(result.editions.splice(index, expected.length), expected);
  return result;
}

/**
 * A release may correct a legacy levels row in place, without adding an edition.
 * Put the earlier PDF ids back, checking the current and restored topic exactly,
 * so that every baseline recorded before the correction keeps its recorded hash.
 */
export function catalogBeforeCorrections<T>(catalog: T): T {
  const result: any = catalogBeforePdfCorrections(catalog);
  restoreRetiredLegacy(result);
  for (const item of (scaleFeedback as any).corrections) {
    const topic = result.grades.find((g: any) => g.grade === item.grade)?.topics.find((t: any) => t.id === item.topicId);
    assert.ok(topic, item.slug);
    for (const edit of item.edits) {
      const leaf = edit.path[edit.path.length - 1];
      const holder = valueAt(topic, edit.path.slice(0, -1));
      const value = holder == null ? undefined : holder[leaf];
      const retiredEdit = [edit.from, edit.to].some((id) => typeof id === 'string' && retiredWorksheetIds.has(id));
      if (value == null) {
        assert.ok(retiredEdit, `${item.slug} ${edit.path.join('.')} is missing and is not a retired id`);
        continue;
      }
      assert.ok([edit.from, edit.to].includes(value), `${item.slug} ${edit.path.join('.')} ${value}`);
      if (value === edit.from) holder[leaf] = edit.to;
    }
  }
  return result;
}

/**
 * A later correction may replace a published revision in place and record the
 * revision it replaced under `replaces`. Put that earlier revision back, after
 * checking the current rows exactly, so that a baseline recorded between the
 * release and its correction still hashes to its recorded value.
 */
export function catalogBeforeReplacedRevisions<T>(catalog: T): T {
  const result: any = structuredClone(catalog);
  for (const item of allPackages as any[]) {
    if (!item.replaces) continue;
    const topic = result.grades.find((g: any) => g.grade === item.grade)?.topics.find((t: any) => t.id === item.topicId);
    const index = topic?.editions?.findIndex((e: any) => e.editionId === item.edition.editionId) ?? -1;
    assert.ok(index >= 0, item.slug);
    const current = topic.editions[index];
    assert.equal(digest(current), item.generatedEditionSha256, item.slug);
    const earlier = item.replaces.edition;
    assert.deepEqual(earlier.levels.map((l: any) => l.key), current.levels.map((l: any) => l.key), item.slug);
    const restored = {
      ...current,
      levels: current.levels.map((level: any, i: number) => ({ ...level, ...earlier.levels[i] })),
      routing: { ...current.routing, siblingPdfQuery: Object.fromEntries(earlier.levels.map((l: any) => ['p' + l.key, l.pdfId])) },
    };
    assert.equal(digest(restored), item.replaces.generatedEditionSha256, item.slug);
    topic.editions[index] = restored;
  }
  return result;
}

export function registryBeforeReplacedRevisions<T>(registry: T): T {
  const result: any = structuredClone(registry);
  for (const item of allPackages as any[]) {
    if (!item.replaces) continue;
    const index = result.editions.findIndex((edition: RegistryEdition) => edition.editionId === item.edition.editionId);
    assert.ok(index >= 0, item.slug);
    assert.deepEqual(result.editions[index], item.edition, item.slug);
    assert.equal(item.replaces.edition.editionId, item.edition.editionId, item.slug);
    result.editions[index] = structuredClone(item.replaces.edition);
  }
  return result;
}

/** Restore a historical release after checking every later published overlay. */
function laterReleases(release: typeof releases[number]) {
  const index = releases.indexOf(release);
  assert.ok(index >= 0, 'unknown historical release');
  return releases.slice(0, index);
}

export function catalogAtRelease<T>(catalog: T, release: typeof releases[number]): T {
  return laterReleases(release).reduce((current, newer) => catalogBeforePackages(current, newer.packages), catalog);
}

export function registryAtRelease<T>(registry: T, release: typeof releases[number]): T {
  return laterReleases(release).reduce((current, newer) => registryBeforeRelease(current, newer.packages.map(p => p.edition)), registry);
}

export function beforeNovember21Registry<T>(registry: T): T {
  return registryBeforeRelease(registry, allPackages.map(item => item.edition));
}

export function beforeNovember21Copy<T>(slug: string, page: T): T {
  return releases.reduce((current, release) => copyBeforeRelease(slug, current, release), page);
}

export function copyBeforeRelease<T>(slug: string, page: T, release: typeof releases[number]): T {
  const item = release.packages.find(p => p.slug === slug);
  const extraEdits: Record<string, { path: (string | number)[], before: string, after: string }[]> =
    release === nextRenew ? nextRenew.additionalLandingEdits : release === thirdRenew ? thirdRenew.additionalLandingEdits : {};
  const companion = extraEdits[slug] ?? [];
  if (!item && !companion.length) return page;
  const result: any = structuredClone(page);
  const edits = item && 'priorCopyEdits' in item && Array.isArray(item.priorCopyEdits)
    ? item.priorCopyEdits : companion;
  for (const edit of edits) {
    const path: (string | number)[] = edit.path;
    const parent = path.slice(0, -1).reduce<any>((node, key) => node[key], result);
    const key = path.at(-1)!;
    assert.equal(strip(parent[key]), edit.after, slug);
    parent[key] = parent[key] === edit.after ? edit.before : isolateMathRuns(edit.before);
  }
  if (!item) return result;
  const section = result.sections.pop();
  assert.equal(strip(section.heading), item.section.heading, slug);
  assert.deepEqual(section.blocks.map((b: any) => strip(b.text)), item.section.blocks.map(b => b.text), slug);
  if (result.bodyFlow) {
    const tail = result.bodyFlow.splice(-1 - section.blocks.length);
    assert.deepEqual(tail.map((b: any) => strip(b.text)), [item.section.heading, ...item.section.blocks.map(b => b.text)], slug);
  }
  assert.equal(result.updatedLine, item.priorUpdatedLine ? release.updatedLine : null, slug);
  result.updatedLine = item.priorUpdatedLine;
  const originalDate = item.priorUpdatedLine?.match(/(\d+)\.(\d+)\.(\d+)$/);
  for (const node of result.jsonLd?.['@graph'] || []) {
    if (['WebPage', 'LearningResource'].includes(node['@type']) && node.dateModified === release.date) {
      assert.ok(originalDate, slug);
      node.dateModified = [originalDate[3], originalDate[2].padStart(2, '0'), originalDate[1].padStart(2, '0')].join('-');
    }
  }
  return result;
}
