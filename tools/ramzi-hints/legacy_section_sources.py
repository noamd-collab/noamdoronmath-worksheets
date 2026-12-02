"""Bind the seven pre-edition junior topics to the renderer that made their PDFs."""

from hashlib import sha256
import json
from pathlib import Path


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def collect(project_root: Path, site_repo: Path):
    docs = site_repo / "docs"
    receipts = [
        *read_json(docs / "new-topics-four-pdf-first-20261118.json")["topics"],
        read_json(docs / "g9-med01-pdf-first-20261115.json"),
        read_json(docs / "g9-eqm01-pdf-first-20261117.json"),
        read_json(docs / "batch10-pdf-first-20261118.json")["newBaseTopic"],
    ]
    catalog = read_json(site_repo / "headless/astro-poc/src/data/catalog.v1.json")
    topics = {(g["grade"], t["id"]): t for g in catalog["grades"] for t in g["topics"]}
    sources = []
    for receipt in receipts:
        topic = topics[(receipt["grade"], receipt["topicId"])]
        folder = receipt.get("sourceFolder")
        if folder is None and receipt["sourceSheetId"] == "G9-MED-01":
            folder = "batches/MS-PROD-ASTRA-G9-MED01-20261115/authoring/out/deliver"
        if not folder:
            raise ValueError(f"Missing release folder for {receipt['sourceSheetId']}")
        candidates = sorted((project_root / folder).rglob("build.json"))
        for row in receipt["levels"]:
            level = row.get("level") or row["key"]
            if not any(l["key"] == level and l["pdfId"] == row["pdfId"] for l in topic["levels"]):
                # A later replacement belongs to its own release receipt.
                continue
            for build in candidates:
                directory = build.parent
                pdf = directory / "sheet.pdf"
                if directory.name != level or not pdf.is_file() or digest(pdf) != row["pdfSha256"]:
                    continue
                sheet = directory / "sheet.json"
                native = directory / "noam-ai.json"
                sheet_hash, native_hash = digest(sheet), digest(native)
                if (read_json(sheet)["package"] != receipt["sourcePackage"] or
                    read_json(native)["package"] != receipt["sourcePackage"] or
                    row.get("sourceSha256", sheet_hash) != sheet_hash or
                    row.get("nativeExportSha256", native_hash) != native_hash):
                    raise ValueError(f"Frozen source mismatch for {row['pdfId']}")
                sources.append({
                    "pdfId": row["pdfId"], "editionId": "legacy", "pdfSha256": row["pdfSha256"],
                    "nativePrefix": receipt["sourcePackage"], "grade": receipt["grade"],
                    "level": level, "title": topic["title"], "sourceSha256": sheet_hash,
                    "nativeExportSha256": native_hash, "dir": str(directory),
                })
                break
            else:
                raise ValueError(f"Missing the reviewed PDF and its measured sections for {row['pdfId']}")
    return sources
