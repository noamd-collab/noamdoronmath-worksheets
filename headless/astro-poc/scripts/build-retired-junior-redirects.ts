/**
 * The retired-sheet list used to be rebuilt from the catalog.
 * Those legacy rows were removed on 16 Dec 2026. Rebuilding now would
 * erase the 404 list, so this script only checks that the file is intact
 * and that the catalog no longer contains those ids.
 * Usage: tsx scripts/build-retired-junior-redirects.ts [--check]
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { buildRetiredJuniorRedirects, topicKey } from '../src/lib/retiredJuniorWorksheets';

const root = dirname(fileURLToPath(import.meta.url));
const poc = dirname(root);
const outPath = join(poc, 'src/data/retired-junior-worksheet-redirects.json');

export function topicPathsFromPages(dir = join(poc, 'src/data/topic-pages')): Record<string, string> {
  const paths: Record<string, string[]> = {};
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const page = JSON.parse(readFileSync(join(dir, name), 'utf8')) as {
      grade?: number;
      path?: string;
      catalogCta?: { catalogTopicId?: number };
    };
    const topicId = page.catalogCta?.catalogTopicId;
    if (page.grade == null || topicId == null || !page.path) continue;
    const key = topicKey(page.grade, topicId);
    paths[key] = paths[key] || [];
    if (!paths[key].includes(page.path)) paths[key].push(page.path);
  }
  const chosen: Record<string, string> = {};
  for (const [key, list] of Object.entries(paths)) {
    chosen[key] = [...list].sort()[0];
  }
  return chosen;
}

export function currentRetiredRedirects(): Record<string, string> {
  return buildRetiredJuniorRedirects(loadCatalog(), topicPathsFromPages());
}

const isDirectRun = !!process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const saved = JSON.parse(readFileSync(outPath, 'utf8')) as Record<string, string>;
  const stillListed = currentRetiredRedirects();
  const leftover = Object.keys(stillListed);
  if (leftover.length) {
    console.error('catalog still lists retired sheets: ' + leftover.slice(0, 5).join(', '));
    process.exit(1);
  }
  if (Object.keys(saved).length !== 423) {
    console.error('retired junior worksheet list should keep 423 ids');
    process.exit(1);
  }
  console.log('retired junior worksheet list kept', Object.keys(saved).length);
}
