"""Match whole-question crops to visible numbers and read the printed answer rows."""
import json
import sys

import pymupdf

from lib.junior_teacher_answers import extract_answers, answer_maps


def measure(job):
    with pymupdf.open(job["path"]) as doc:
        questions = job["questions"]
        parts = [{"q": row["q"], "part": part} for row in questions for part in row["parts"]]
        first, answers = extract_answers(doc, parts, job["sha256"])
        # The question body in the section data can exclude the right-hand
        # number column. Check that each full-width crop includes exactly its
        # own printed label, including when a question continues on a new page.
        anchors = {}
        for page_number in range(1, first):
            page = doc[page_number - 1]
            for trace in page.get_texttrace():
                x, y, _, bottom = trace["bbox"]
                if x < .87 * page.rect.width or trace["type"] != 0 or trace["opacity"] < .99:
                    continue
                label = "".join(chr(char[0]) for char in trace["chars"]).strip()
                match = answer_maps.NUMBER.fullmatch(label)
                if match:
                    anchors.setdefault(page_number, []).append((
                        int(match[1] or match[2]), x / page.rect.width, (y + bottom) / (2 * page.rect.height)))
        pins = []
        for question in questions:
            found = [(number, dict(page=box["page"], x=x, y=y))
                     for box in question["crops"] for number, x, y in anchors.get(box["page"], [])
                     if box["y"] <= y < box["y"] + box["h"]]
            if [n for n, _ in found] != [question["q"]]:
                raise ValueError(f"{job['path']} question {question['q']}: {found}")
            pins.append(found[0][1])
        return {"pageCount": len(doc), "answerStartPage": first, "pins": pins, "answers": answers}


if __name__ == "__main__":
    json.dump([measure(job) for job in json.load(sys.stdin)], sys.stdout)
