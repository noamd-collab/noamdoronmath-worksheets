import type { APIRoute } from 'astro';
import matcher from '../../../../noam-ai/site-companion/student-worksheet.js?raw';
import { isMiddleSchoolGrade } from '../lib/grades';
import { loadCatalog } from '../lib/catalog/loadCatalog';
import { buildStudentWorksheetRows } from '../lib/studentWorksheetLookup';

// Expose the middle-school editions from the public catalog, including local print PDFs.
// This static module is lazy-loaded by both versions of the public navigation widget.
export const prerender = true;

export const GET: APIRoute = () => {
  const rows = buildStudentWorksheetRows(loadCatalog()).filter(row => isMiddleSchoolGrade(row.grade));
  const module = `${matcher}
const rows = ${JSON.stringify(rows)};
export function lookupStudentWorksheet(message) {
  const result = findStudentWorksheet(message, rows);
  if (result) {
    for (const link of [result.primary, ...(result.chips || [])]) {
      if (link && link.href) link.href = new URL(link.href, import.meta.url).href;
    }
  }
  return result;
}
`;
  return new Response(module, {
    headers: {
      'content-type': 'text/javascript; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  });
};
