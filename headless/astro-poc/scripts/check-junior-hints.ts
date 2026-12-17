import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { studentFacingEditions } from '../src/lib/catalog/editions';
import { partialHintCount } from '../src/lib/catalog/partialHints';
import { buildWorksheetHref } from '../src/lib/worksheetLinks';
import { matchesHintSource } from '../src/lib/partialBaseHints';
import { parsePartialHintIndex } from '../src/lib/partialWorksheetHints';
import { parseSectionIndex } from '../src/lib/partialRamziSource';
import sectionRegistry from '../src/data/ramzi-section-index.v1.json';

const site = fileURLToPath(new URL('../public/noam-ai/', import.meta.url));
const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
const sections: Record<string, (typeof sectionRegistry)[keyof typeof sectionRegistry]> = sectionRegistry;

function checkPartial(id: string, expected: number) {
  const bytes = readFileSync(site + 'partial-hints/' + id + '.json');
  const hints = parsePartialHintIndex(JSON.parse(bytes.toString()), id);
  const source = readFileSync(site + 'section-chat/' + id + '.json');
  const binding = sections[id];
  if (!binding || sha(source) !== binding.sha256) throw new Error('Section index mismatch ' + id);
  const index = parseSectionIndex(JSON.parse(source.toString()), id, binding);
  if (!hints || !index || !matchesHintSource(hints, index) || hints.items.length !== expected) {
    throw new Error('Partial hint binding mismatch ' + id);
  }
  const items = new Map(index.questions.flatMap(q => q.items.map(i => [i.id, [q.q, i.part]] as const)));
  for (const item of hints.items) {
    const pair = items.get(item.exerciseId);
    if (!pair || pair[0] !== item.q || pair[1] !== item.part) {
      throw new Error('Partial hint section mismatch ' + item.exerciseId);
    }
  }
  return sha(bytes);
}

// The legacy copy list is not the student catalog. Reviewed editions (including
// base bindings) can live only in public/, and partial readers have no manifest.
export function checkJuniorHints(mirrored: Set<string>, retired: Set<string>) {
  const catalog = loadCatalog();
  const rows = new Map<string, string>();
  const counts = { mirrored: 0, reviewed: 0, partial: 0, sections: 0 };
  for (const { grade, topics } of catalog.grades) {
    if (grade < 7 || grade > 9) continue;
    for (const topic of topics) for (const edition of studentFacingEditions(topic, grade)) {
      for (const level of edition.levels) {
        const id = level.pdfId;
        if (!/^[a-f0-9]{32}$/.test(id) || retired.has(id)) throw new Error('Invalid or retired student PDF ' + id);
        const route = edition.routing;
        const full = route.usesViewer && route.aiHintShown;
        const category = full ? (mirrored.has(id) ? 'mirrored' : 'reviewed') : 'partial';
        let size: number;
        let digest: string;
        if (full) {
          const bytes = readFileSync(category === 'mirrored'
            ? new URL('../../../noam-ai/manifests/' + id + '.json', import.meta.url)
            : site + 'manifests/' + id + '.json');
          digest = sha(bytes);
          const m = JSON.parse(bytes.toString());
          const url = new URL(buildWorksheetHref({
            catalog, grade, topic, editionId: edition.editionId, levelKey: level.key,
          }), 'https://viewer.local');
          const params = url.searchParams;
          const editionId = params.get('edition') ?? undefined;
          const code = ({a:'A', b:'B', c:'E', c2:'E2'} as Record<string,string>)[params.get('lv') ?? ''];
          if (params.get('pdf') !== id || m.pdfHash !== id || m.editionId !== editionId ||
              !code || m.levelCode !== code || m.prefix !== params.get('x') ||
              String(m.grade) !== params.get('g') || !Array.isArray(m.exercises) || !m.exercises.length) {
            throw new Error('Viewer binding mismatch ' + id);
          }
          size = m.exercises.length;
          if (editionId || category === 'reviewed') {
            const proof = 'ramzi' in level && level.ramzi;
            if (!proof || proof.status !== 'ready' || proof.manifestSha256 !== digest ||
                !('pdfSha256' in level) || level.pdfSha256 !== m.sourceSha256 ||
                proof.itemCount !== size || proof.hintCount !== 3 * size) {
              throw new Error('Reviewed viewer proof mismatch ' + id);
            }
          }
        } else {
          size = partialHintCount(edition, level, {grade, topic});
          if (!size || mirrored.has(id)) throw new Error('Missing or conflicting hint route ' + id);
          digest = checkPartial(id, size);
        }
        const row = [id, category, size, digest].join(':');
        if (rows.has(id)) {
          if (rows.get(id) !== row) throw new Error('Conflicting student PDF ' + id);
          continue;
        }
        counts[category]++;
        counts.sections += size;
        rows.set(id, row);
      }
    }
  }
  return { ...counts, sheets: rows.size, sha256: sha([...rows.values()].sort().join('\n')) };
}
