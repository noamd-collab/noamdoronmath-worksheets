import corrections from "../../headless/astro-poc/src/data/worksheet-pdf-corrections.json" with { type: "json" };

/** The standalone Wix guide links to the existing catalog on the site that owns the corrected PDFs. */
export function companionPdfCatalog(catalog, standalone = false) {
  const worksheetPdfHrefs = {};
  for (const grade of catalog.grades) {
    for (const topic of grade.topics) {
      for (const level of topic.levels) {
        if (!Object.hasOwn(corrections, level.pdfId)) continue;
        worksheetPdfHrefs[level.pdfId] = standalone
          ? "https://www.noamdoronmath.co.il/worksheets?grade=" + grade.grade + "&topic=" + (topic.parent ?? topic.id)
          : "/worksheet-pdfs/corrections/" + level.pdfId + ".pdf";
      }
    }
  }
  return { ...catalog, worksheetPdfHrefs };
}
