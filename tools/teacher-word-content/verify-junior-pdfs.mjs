#!/usr/bin/env node
// Offline comparison only. No PDF is downloaded, rebuilt or modified here.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadJuniorSource } from '../../headless/astro-poc/scripts/lib/junior-word-sources.mjs';

const [original, rebuilt] = process.argv.slice(2);
if (!original || !rebuilt) throw new Error('Expected original and rebuilt PDF directories');
const directory = fileURLToPath(new URL('../../worksheet-sources/', import.meta.url));
const manifest = JSON.parse(readFileSync(join(directory, 'manifest.json')));
const registry = JSON.parse(readFileSync(new URL('../../headless/catalog/worksheet-editions.v1.json', import.meta.url)));
const levels = new Map(registry.editions.flatMap(e => e.levels.map(l => [l.pdfId, l])));
let sheets = 0, pages = 0;
const failures = [];
for (const [id, entry] of Object.entries(manifest.sheets)) {
  try {
    const level = levels.get(id);
    assert.ok(level, 'PDF missing from registry');
    loadJuniorSource(directory, entry, level);
    for (const folder of [original, rebuilt]) {
      const bytes = readFileSync(join(folder, id + '.pdf'));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), level.pdfSha256, 'PDF mismatch in ' + folder);
    }
    sheets++;
    pages += entry.verification.pages;
  } catch (error) {
    failures.push({ id, error: error.message });
  }
}
console.log(JSON.stringify({ sheets, pages, failures }));
if (!sheets || failures.length) process.exitCode = 1;
