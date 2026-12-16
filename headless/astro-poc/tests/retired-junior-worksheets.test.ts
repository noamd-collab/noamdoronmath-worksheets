import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';
import { studentFacingEditions } from '../src/lib/catalog/editions';
import {
  RETIRED_JUNIOR_WORKSHEET_REDIRECTS,
  retiredJuniorRequestTarget,
} from '../src/lib/retiredJuniorWorksheets';
import { buildWorksheetHref, worksheetPdfHref } from '../src/lib/worksheetLinks';
import { renderRobotsTxt } from '../src/lib/siteSeo';
import { currentRetiredRedirects } from '../scripts/build-retired-junior-redirects';

test('retired junior-high redirects match the catalog and keep a sheet that is still listed', () => {
  // The committed map is the list of sheets removed from the catalog on 16 Dec 2026.
  // A fresh build now finds nothing left to retire.
  assert.deepEqual(currentRetiredRedirects(), {});
  assert.equal(Object.keys(RETIRED_JUNIOR_WORKSHEET_REDIRECTS).length, 423);
  const catalog = loadCatalog();
  const stillListed = new Set<string>();
  for (const grade of catalog.grades) {
    for (const topic of grade.topics) {
      for (const edition of studentFacingEditions(topic, grade.grade)) {
        for (const level of edition.levels) stillListed.add(level.pdfId);
      }
    }
  }
  for (const pdfId of Object.keys(RETIRED_JUNIOR_WORKSHEET_REDIRECTS)) {
    assert.equal(stillListed.has(pdfId), false, pdfId);
    assert.match(RETIRED_JUNIOR_WORKSHEET_REDIRECTS[pdfId], /^\//);
  }
  const keptReview = catalog.grades.find(g => g.grade === 9)!.topics.find(t => t.id === 21)!;
  for (const level of keptReview.levels) {
    assert.equal(RETIRED_JUNIOR_WORKSHEET_REDIRECTS[level.pdfId], undefined);
  }
  const removed = 'b6b9bf5985484191b71c0c864fd04c31';
  const target = RETIRED_JUNIOR_WORKSHEET_REDIRECTS[removed];
  assert.equal(target, '/coordinate-plane-scale-grade-7');
  assert.equal(retiredJuniorRequestTarget('/worksheet-viewer-noam.html', new URLSearchParams({ pdf: removed, g: '7' })), target);
  assert.equal(retiredJuniorRequestTarget(`/_files/ugd/d8e7ad_${removed}.pdf`, new URLSearchParams()), target);
  assert.equal(retiredJuniorRequestTarget('/worksheet-viewer-noam.html', new URLSearchParams({ pdf: '0123456789abcdef0123456789abcdef' })), null);
  assert.equal(retiredJuniorRequestTarget('/grade-1', new URLSearchParams({ pdf: removed })), null);
  const topic = catalog.grades.find(g => g.grade === 7)!.topics.find(t => t.id === 1)!;
  assert.equal(topic.levels.length, 0);
  assert.ok(topic.editions?.[0]?.levels.length);
  const current = topic.editions![0].levels[0];
  assert.equal(buildWorksheetHref({ catalog, grade: 7, topic, levelKey: current.key, editionId: topic.editions![0].editionId }).includes(current.pdfId), true);
  assert.equal(worksheetPdfHref(catalog, removed), target);
  const robots = renderRobotsTxt(true);
  assert.match(robots, /Allow: \//);
  assert.doesNotMatch(robots, /Disallow:\s*\/(?:worksheet-viewer|_files)/);
  const middleware = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  assert.match(middleware, /rewrite\('\/404'\)/);
  assert.doesNotMatch(middleware, /context\.redirect\(retired/);
  const notFound = readFileSync(new URL('../src/pages/404.astro', import.meta.url), 'utf8');
  assert.match(notFound, /noindex/);
  assert.match(notFound, /X-Robots-Tag', 'noindex'/);
});
