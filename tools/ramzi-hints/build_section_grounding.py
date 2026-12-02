"""Generate student-only section grounding from the PDF's exact production build.

Run from any directory with Python 3, PyMuPDF and the Astro project's npm dependencies.
--project-root is the middle-school production project. --source-root may be repeated
for corrected editions archived separately. --printable-index joins the independently
measured PDF-only sources which have no native export. Without it, existing printable
bindings are retained and verified. --stage-native allows a first, incomplete local run.
"""

import argparse
from collections import defaultdict
from hashlib import sha256
import json
import re
from pathlib import Path
import subprocess

import pymupdf

from legacy_section_sources import collect
from printed_section_figure import printed_visual


REPO = Path(__file__).resolve().parents[2]
ASTRO = REPO / "headless/astro-poc"
PUBLIC = ASTRO / "public/noam-ai/section-chat"
INDEX = ASTRO / "src/data/ramzi-section-index.v1.json"
FIGURES = ASTRO / "public/noam-ai/section-figures"


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def read(path):
    return json.loads(path.read_bytes())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def eligible_rows(project, legacy_file):
    catalog = json.loads(subprocess.check_output(
        [ASTRO / "node_modules/.bin/tsx", "scripts/list-ramzi-section-sources.ts"], cwd=ASTRO
    ))
    legacy = {row["pdfId"]: row for row in (read(legacy_file) if legacy_file else collect(project, REPO))}
    rows = {}
    for row in catalog:
        pdf_id = row["pdfId"]
        if not row.get("pdfSha256"):
            receipt = legacy[pdf_id]
            require(row["grade"] == receipt["grade"] and row["level"] == receipt["level"] and
                    row["editionId"] == receipt["editionId"], f"Legacy edition mismatch: {pdf_id}")
            row.update(receipt)
        row.setdefault("levelCode", {"a": "A", "b": "B", "c": "E"}[row["level"]])
        require(pdf_id not in rows or rows[pdf_id] == row, f"Ambiguous catalog PDF: {pdf_id}")
        rows[pdf_id] = row
    return rows


def locate_builds(roots, rows):
    needed = {r["pdfSha256"]: r for r in rows.values() if r.get("nativeExportSha256")}
    found = {}
    for root in roots:
        output = subprocess.run(
            ["rg", "--files", "--hidden", "--no-ignore", str(root), "-g", "build.json",
             "-g", "!.git", "-g", "!node_modules"], capture_output=True, check=True, text=True
        ).stdout
        for path in sorted(map(Path, output.splitlines())):
            build = read(path)
            hashes = build.get("files", {})
            pdf_hash = hashes.get("sheet.pdf")
            row = needed.get(pdf_hash)
            if not row or pdf_hash in found or hashes.get("sheet.json") != row["sourceSha256"]:
                continue
            private = path.parent
            public = private
            if "private" in private.parts and not (private / "sheet.pdf").is_file():
                parts = list(private.parts)
                parts[parts.index("private")] = "package"
                public = Path(*parts)
            pdf, sheet, native = public / "sheet.pdf", private / "sheet.json", public / "noam-ai.json"
            if all(p.is_file() and digest(p) == expected for p, expected in (
                (pdf, pdf_hash), (sheet, row["sourceSha256"]), (native, row["nativeExportSha256"])
            )):
                found[pdf_hash] = (pdf, sheet, native, build)
    missing = [r["pdfId"] for h, r in needed.items() if h not in found]
    require(not missing, f"No exact PDF/source/export build for {', '.join(missing)}")
    return found


def crop_regions(blocks, pages):
    """Union the original layout boxes on each page without extending onto the answer key."""
    bounds = {}
    for page, x0, y0, x1, y1 in blocks:
        width, height = pages[page]
        require(0 <= x0 < x1 <= width+.02 and 0 <= y0 < y1 <= height+.02, "Off-page source box")
        if page in bounds:
            box = bounds[page]
            bounds[page] = (min(x0, box[0]), min(y0, box[1]), max(x1, box[2]), max(y1, box[3]))
        else:
            bounds[page] = (x0, y0, x1, y1)
    crops = []
    for page, (x0, y0, x1, y1) in sorted(bounds.items()):
        width, height = pages[page]
        x, y = round(x0/width, 5), round(y0/height, 5)
        crops.append({"page": page+1, "x": x, "y": y, "w": round(x1/width-x, 5), "h": round(y1/height-y, 5)})
    return crops


def student_stem(question):
    lines = []
    if example := question.get("example"):
        lines.extend([example["title"], *example["lines"]])
    lines.append(question["text"])
    if table := question.get("table"):
        lines.extend(" | ".join(row) for row in [table["head"], *table["rows"]])
    require(all(isinstance(line, str) for line in lines), "Invalid printed question text")
    return "\n".join(lines)


def curriculum_lines(tools):
    # The source contains short names such as א׳ and ב׳ in several different
    # subjects. Preserve the authored grade and topic grouping as well as order.
    grouped = defaultdict(list)
    for tool in tools:
        group, _, _ = tool["id"].rpartition(".")
        require(group and isinstance(tool["name"], str), "Invalid curriculum entry")
        grouped[group].append(tool["name"])
    lines = [group + " — " + " / ".join(names) for group, names in grouped.items()]
    require(len(lines) <= 100 and all(len(line) <= 2000 for line in lines), "Curriculum exceeds tutor bounds")
    return lines


def label_boxes(pdf):
    """Measure printed Hebrew part glyphs separately from the writing space below them."""
    positions = defaultdict(list)
    for page in pdf:
        flags = pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES
        for block in page.get_text("dict", flags=flags)["blocks"]:
            for line in block.get("lines", []):
                for span in line["spans"]:
                    match = re.fullmatch(r"\s*[.׳)]?([א-ת])[.׳)]?\s*", span["text"])
                    if match:
                        positions[(page.number, match[1])].append(span["bbox"])
    return positions


def printed_pin(label, region, positions, pages):
    page, _, top, right, bottom = region
    # Match the glyph inside the renderer's specific item, in its RTL label column.
    matches = [
        box for box in positions[(page, label)]
        if right - 45 < box[2] < right + 2 and top - 2 < box[1] < top + 30 and box[3] <= bottom + 2
    ]
    require(len(matches) == 1, f"Expected one printed label {label} on page {page+1}: {matches}")
    left, top, right, bottom = matches[0]
    width, height = pages[page]
    return {"page": page+1, "x": round((left+right)/(2*width), 5), "y": round((top+bottom)/(2*height), 5)}


def render_document(row, source, pdf):
    _, sheet_path, native_path, build = source
    sheet, native = read(sheet_path), read(native_path)
    prefix, level = row["nativePrefix"], row["level"]
    require(sheet["package"] == native["package"] == prefix and
            sheet["level"] == native["level"] == level and
            str(sheet["curriculum"]["grade"]) == str(native["curriculum"]["grade"]) == str(row["grade"]),
            f"Worksheet identity mismatch: {row['pdfId']}")
    native_questions = {q["id"]: q for q in native["questions"]}
    figures = defaultdict(list)
    for figure in native["figures"]:
        figures[figure["question"]].append(figure)
    by_key = build["text_binding"]["blocks"]
    pages = [(page.rect.width, page.rect.height) for page in pdf]
    printed_labels = label_boxes(pdf)
    answer_pages = {r[0] for k, regions in by_key.items() if k.startswith("answer:") for r in regions}
    questions = []
    ids = set()
    for q in sheet["questions"]:
        key, number = q["id"], q["n"]
        nq = native_questions[key]
        require(nq["label"] == number and nq["text"] == q["text"], f"Native stem differs: {key}")
        shared = list(by_key["stem:"+key+":0"])
        for kind in ("example", "table", "fig"):
            shared.extend(by_key.get(kind+":"+key, []))
        all_regions = list(shared)
        items = []
        question = {"q": number, "nativeId": key, "stem": student_stem(q), "items": items}
        if q.get("figure"):
            require(q["figure"] == nq["figure_id"], f"Figure mismatch for {key}")
            drawings = figures[key]
            require(nq["figure_id"] in [f["id"] for f in drawings], f"Missing bound drawing: {key}")
            question["figureId"] = nq["figure_id"]
            question["figureIds"] = [f["id"] for f in drawings]
            figure_regions = by_key["fig:"+key]
            require(not any(r[0] in answer_pages for r in figure_regions), f"Figure on answer page: {key}")
            question["figureCrops"] = crop_regions(figure_regions, pages)
            question["figureSha256"] = printed_visual(pdf, question["figureCrops"], FIGURES)["sha256"]
            labels = list(dict.fromkeys(label["text"] for drawing in drawings
                          for label in drawing["objects"].get("labels", []) if label.get("text") and label.get("ink_box")))
            if labels:
                question["figureLabels"] = labels
        native_items = {i["id"]: i for i in nq["items"]}
        for item in q["items"]:
            part, item_key = item["label"], item["id"]
            ni = native_items[item_key]
            require(ni["label"] == part and ni["text"] == item["text"], f"Native part differs: {item_key}")
            regions = by_key["item:"+item_key]
            pin = printed_pin(part, regions[0], printed_labels, pages)
            identity = f"{prefix}-{row['levelCode']}-Q{number:02d}{part}"
            require(identity not in ids, f"Repeated part: {identity}")
            ids.add(identity)
            items.append({"id": identity, "nativeId": item_key, "part": part, "text": item["text"], "pin": pin})
            all_regions.extend(regions)
        require(not any(r[0] in answer_pages for r in all_regions), f"Question overlaps answer-key page: {row['pdfId']} {key}")
        require(len(native_items) == len(items) > 0, f"Incomplete question: {key}")
        question["crops"] = crop_regions(all_regions, pages)
        questions.append(question)
    require(len(questions) == len(native_questions), "Native question count differs")
    scope = sheet["curriculum"]
    return {
        "version": 1, **{k: row[k] for k in ("pdfId", "editionId", "pdfSha256", "sourceSha256",
        "nativeExportSha256", "nativePrefix", "grade", "level", "topicId", "topic")},
        "title": sheet["title"], "permittedTools": curriculum_lines(scope["allowed_tools"]),
        "deferredTools": curriculum_lines(scope["not_yet_allowed"]), "questions": questions
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project-root", required=True, type=Path)
    parser.add_argument("--source-root", action="append", type=Path, default=[])
    parser.add_argument("--legacy-sources", type=Path)
    parser.add_argument("--printable-index", type=Path)
    parser.add_argument("--stage-native", action="store_true", help="Allow missing printable bindings during local preparation")
    args = parser.parse_args()
    rows = eligible_rows(args.project_root, args.legacy_sources)
    builds = locate_builds([args.project_root, *args.source_root], rows)
    payloads, index = {}, {}
    if args.printable_index:
        supplemental = read(args.printable_index)
    else:
        prior = read(INDEX) if INDEX.is_file() else {}
        supplemental = {k: v for k, v in prior.items() if k in rows and not rows[k].get("nativeExportSha256")}
    printable_ids = {k for k, v in rows.items() if not v.get("nativeExportSha256")}
    require(args.stage_native or set(supplemental) == printable_ids, "Missing current printable bindings; supply --printable-index")
    for pdf_id, row in sorted(rows.items()):
        if row.get("nativeExportSha256"):
            source = builds[row["pdfSha256"]]
            with pymupdf.open(source[0]) as pdf:
                document = render_document(row, source, pdf)
            data = encoded(document)
            payloads[pdf_id] = data
        elif pdf_id in supplemental:
            data = (PUBLIC / (pdf_id+".json")).read_bytes()
            document = json.loads(data)
            require(all(document[k] == row[k] for k in ("editionId", "pdfId", "pdfSha256", "grade", "level")),
                    f"Printable binding mismatch: {pdf_id}")
        else:
            continue
        meta = {"editionId": row["editionId"], "pdfSha256": row["pdfSha256"],
                "sections": sum(len(q["items"]) for q in document["questions"]), "sha256": sha256(data).hexdigest()}
        if pdf_id in supplemental:
            require(meta == supplemental[pdf_id], f"Printable byte or count mismatch: {pdf_id}")
        index[pdf_id] = meta
    require(set(supplemental) <= set(index), "Printable index contains inactive PDF")
    PUBLIC.mkdir(parents=True, exist_ok=True)
    for pdf_id, data in payloads.items():
        (PUBLIC / (pdf_id+".json")).write_bytes(data)
    INDEX.write_bytes(encoded(index))
    print(f"{len(index)} PDF assets, {sum(m['sections'] for m in index.values())} student sections")


if __name__ == "__main__":
    main()
