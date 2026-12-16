"""Locate the printed Hebrew answer key and verify each row against its question."""

from importlib import import_module
import re

import pymupdf

# Reuse the existing PDF row, anchor, vector and ink checks used by the teacher CLI.
answer_maps = import_module("build-teacher-answer-maps")


def _part_labels(page):
    """The worksheet engine prints the answer part labels as single bold letters."""
    for trace in page.get_texttrace():
        if (trace["type"] != 0 or trace["opacity"] < .99
                or not trace["flags"] & pymupdf.TEXT_FONT_BOLD):
            continue
        text = "".join(chr(char[0]) for char in trace["chars"]).strip()
        if re.fullmatch("[א-ת]", text):
            yield pymupdf.Rect(trace["bbox"]), text


def extract_answers(doc, questions, expected_sha256, *, ink_edges=False):
    """Return the first answer page (1-based) and the verified whole-answer crops.

    The input is an open, file-backed student PDF. The key can span several
    pages. Numbered answer rows keep all their parts on the same page.
    """
    start = next((i + 1 for i in reversed(range(len(doc)))
                  if doc[i].get_text().startswith("תשובות סופיות")), None)
    if start is None:
        raise ValueError("Missing תשובות סופיות heading")
    source = {"pageCount": len(doc), "answerStartPage": start, "questions": questions}
    result, _ = answer_maps.build_answer_map(
        doc.name, source, expected_sha256, raster_check=True, ink_edges=ink_edges)

    # build_answer_map records the *expected* part list. Compare the actual
    # labels in each visible row, independently of the checked question data.
    labels = {}
    for number in range(start, len(doc) + 1):
        page = doc[number - 1]
        labels[number] = page.rect, list(_part_labels(page))
    for answer in result["questions"]:
        actual = []
        for crop in answer["crops"]:
            page_rect, parts = labels[crop["page"]]
            row = pymupdf.Rect(0, crop["y"] * page_rect.height, page_rect.width,
                               (crop["y"] + crop["h"]) * page_rect.height)
            actual.extend(part for box, part in parts if answer_maps.rect_contains(row, box))
        if actual != answer["parts"]:
            raise ValueError(f"Question {answer['q']}: answer labels {actual} differ from {answer['parts']}")
    return start, result["questions"]
