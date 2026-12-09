#!/usr/bin/env node
/**
 * The retired-sheet 301 and the page rate limit have to be inside the worker
 * bundle. Middleware never sees /_files or the static viewer, because the
 * asset handler answers first.
 */
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RETIRED_MARKER = 'X-Noam-Retired-Sheet';
export const PAGE_RATE_LIMIT_MARKER = 'X-Noam-Page-Rate-Limit';

export async function workerBundleHasMarker(serverDir, marker) {
  const root = path.resolve(serverDir);
  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const absolute = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (await walk(absolute)) return true;
      } else if (entry.isFile()) {
        const text = await readFile(absolute, 'utf8');
        if (text.includes(marker)) return true;
      }
    }
    return false;
  }
  return walk(root);
}

export async function workerBundleHasRetiredSheetGuard(serverDir) {
  return workerBundleHasMarker(serverDir, RETIRED_MARKER);
}

export async function workerBundleHasPageRateLimit(serverDir) {
  return workerBundleHasMarker(serverDir, PAGE_RATE_LIMIT_MARKER);
}

async function main() {
  const projectRoot = process.cwd();
  const metadata = JSON.parse(await readFile(path.join(projectRoot, '.wix/build-metadata.json'), 'utf8'));
  const serverDir = path.resolve(projectRoot, metadata.serverDir);
  const missing = [];
  if (!(await workerBundleHasRetiredSheetGuard(serverDir))) missing.push('retired junior sheet guard');
  if (!(await workerBundleHasPageRateLimit(serverDir))) missing.push('page rate limit guard');
  if (missing.length) {
    console.error(`Worker bundle is missing: ${missing.join(', ')}.`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Retired junior worker check failed: ${error.message}`);
    process.exitCode = 1;
  });
}
