"use strict";
const {createHash}=require("node:crypto");
const revisions=require("./printed-task-revisions.json");
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");

// The historical ledger signed a label for each PDF-only item. Recover that
// exact manifest only when BOTH byte digests and the original PDF match.
// Never reinterpret canonical, native or newly authored task text as a label.
function priorPrintedManifest(pdf,raw){
  const revision=revisions[pdf];
  if(!revision){return null;}
  if(digest(raw)!==revision.current){throw new Error("Unexpected printed task revision for "+pdf);}
  const data=JSON.parse(raw);
  if(data.pdfHash!==pdf||data.sourceSha256!==revision.sourceSha256||
     data.nativeExportSha256||data.editionId||data.exercises.length!==revision.count){
    throw new Error("Printed PDF binding mismatch for "+pdf);
  }
  for(const item of data.exercises){
    item.text="שאלה "+item.q+(item.part?", סעיף "+item.part:"");
    item.context="";
    item.prompt=item.prompt.split("\n")[0];
  }
  const prior=JSON.stringify(data,null,raw.startsWith("{\n")?2:0)+(raw.endsWith("\n")?"\n":"");
  if(digest(prior)!==revision.previous){throw new Error("Printed label manifest changed for "+pdf);}
  return prior;
}
module.exports={priorPrintedManifest,revisions};
