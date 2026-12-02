import { studentFacingEditions } from '../src/lib/catalog/editions';
import { loadCatalog } from '../src/lib/catalog/loadCatalog';

// Use the same edition selection as the topic and practice pages, including aliases.
const rows = [];
for (const grade of loadCatalog().grades) {
  if (grade.grade < 7 || grade.grade > 9) continue;
  for (const topic of grade.topics) {
    for (const edition of studentFacingEditions(topic, grade.grade)) {
      if (edition.routing.usesViewer) continue;
      for (const level of edition.levels) {
        rows.push({
          grade: grade.grade,
          topicId: topic.id,
          topic: topic.title,
          editionId: edition.viewerEditionId || edition.editionId,
          nativePrefix: edition.routing.resolvedNoamPrefix,
          level: level.key,
          levelCode: level.viewerLevel,
          pdfId: level.pdfId,
          pdfSha256: 'pdfSha256' in level ? level.pdfSha256 : undefined,
          sourceSha256: 'sourceSha256' in level ? level.sourceSha256 : undefined,
          nativeExportSha256: 'nativeExportSha256' in level ? level.nativeExportSha256 : undefined,
        });
      }
    }
  }
}
process.stdout.write(JSON.stringify(rows));
