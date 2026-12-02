"""Save the actual printed figure, from measured boxes in a verified student PDF."""

from hashlib import sha256
from io import BytesIO
from math import isfinite
from pathlib import Path
from tempfile import NamedTemporaryFile

import pymupdf
from PIL import Image, ImageChops

# A bound on decoded pixels and encoded bytes for the tutor's image request.
MAX_WIDTH = 1280
MAX_HEIGHT = 1800
MAX_JPEG_BYTES = 220_000


def _printed_piece(doc, crop):
    page_number = crop["page"]
    if type(page_number) is not int or not 1 <= page_number <= len(doc):
        raise ValueError("Figure page must belong to the source PDF")
    x, y, w, h = (crop[key] for key in ("x", "y", "w", "h"))
    if (not all(type(n) in (int, float) and isfinite(n) for n in (x, y, w, h)) or
            min(x, y) < 0 or min(w, h) <= 0 or x + w > 1.00001 or y + h > 1.00001):
        raise ValueError("Figure must fit within the measured PDF page")
    page = doc[page_number - 1]
    box = page.rect
    clip = pymupdf.Rect(box.x0 + x * box.width, box.y0 + y * box.height,
                        box.x0 + min(1, x + w) * box.width, box.y0 + min(1, y + h) * box.height)
    if clip.is_empty:
        raise ValueError("Figure has no measurable area on the PDF page")
    # Up to two pixels per PDF point lets the model read small angle marks and labels.
    scale = min(2, MAX_WIDTH / clip.width, MAX_HEIGHT / clip.height)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale), clip=clip,
                         colorspace=pymupdf.csRGB, alpha=False, annots=False)
    piece = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    # Trim only unprinted white margins, keeping a small surround for antialiased lines.
    ink = ImageChops.difference(piece, Image.new("RGB", piece.size, "white")).getbbox()
    if not ink:
        raise ValueError("Measured figure contains no printed pixels")
    l, t, r, b = ink
    return piece.crop((max(0, l - 5), max(0, t - 5), min(piece.width, r + 5), min(piece.height, b + 5)))


def printed_visual(doc, figure_crops, output_dir):
    """Return {sha256} for a JPEG saved below output_dir.

    doc is the original, SHA-verified PDF. Callers supply only measured figure
    boxes from its student pages, in reading order, and exclude answer pages
    before invoking this function. No browser-supplied images or text are used.
    """
    if not isinstance(figure_crops, (list, tuple)) or not 1 <= len(figure_crops) <= 12:
        raise ValueError("A printed visual requires a bounded list of measured figure boxes")
    pieces = [_printed_piece(doc, crop) for crop in figure_crops]
    if len(pieces) == 1:
        image = pieces[0]
    else:
        width = max(piece.width for piece in pieces)
        height = sum(piece.height for piece in pieces) + 8 * (len(pieces) - 1)
        image = Image.new("RGB", (width, height), "white")
        y = 0
        for piece in pieces:
            image.paste(piece, ((width - piece.width) // 2, y))
            y += piece.height + 8
        image.thumbnail((MAX_WIDTH, MAX_HEIGHT), Image.Resampling.LANCZOS)

    # Keep sharp coloured labels and fine geometry. Large scans get a bounded
    # fallback only when the higher-quality JPEG exceeds the wire limit.
    for quality in (88, 78, 68):
        stream = BytesIO()
        image.save(stream, format="JPEG", quality=quality, subsampling=0, optimize=True)
        data = stream.getvalue()
        if len(data) <= MAX_JPEG_BYTES:
            break
    else:
        raise ValueError(f"Measured figure exceeds the JPEG byte limit ({image.size})")

    digest = sha256(data).hexdigest()
    directory = Path(output_dir)
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / (digest + ".jpg")
    if target.exists():
        if target.read_bytes() != data:
            raise ValueError("Existing figure bytes differ from their SHA-256 filename")
    else:
        with NamedTemporaryFile(dir=directory, delete=False) as temporary:
            temporary.write(data)
            temp_path = Path(temporary.name)
        try:
            temp_path.replace(target)
        finally:
            temp_path.unlink(missing_ok=True)
    return {"sha256": digest}
