// The print pipeline already paints every selected question, diagram and answer.
// Package those same surfaces in their printed order, without reloading any source PDF.
const width = 1166, height = 1650;
const inset = 83, top = 45, contentWidth = width - 2 * inset;
const bottom = height - 55;

function wrappedLines(ctx, text) {
  const lines = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      if (line && ctx.measureText(line + ' ' + word).width > contentWidth) {
        lines.push(line);
        line = '';
      }
      if (ctx.measureText(word).width > contentWidth) {
        for (const char of word) {
          if (line && ctx.measureText(line + char).width > contentWidth) {
            lines.push(line);
            line = '';
          }
          line += char;
        }
      } else line += (line ? ' ' : '') + word;
    }
    lines.push(line);
  }
  return lines;
}

// Each A4 page contains one PDF image XObject. Offsets count encoded bytes,
// including binary image data, so pages can be opened independently by any reader.
function imagePdf(images) {
  const chunks = [], offsets = [0];
  let length = 0;
  const append = part => {
    chunks.push(part);
    length += typeof part === 'string' ? part.length : part.size;
  };
  const object = (id, ...parts) => {
    offsets[id] = length;
    append(id + ' 0 obj\n');
    parts.forEach(append);
    append('\nendobj\n');
  };
  append('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => (3 + 3 * i) + ' 0 R').join(' ')}] >>`);
  images.forEach(({ blob, filter }, i) => {
    const id = 3 + 3 * i;
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.890] /Resources << /XObject << /Im ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    const draw = ['q', '595.276 0 0 841.890 0 0 cm', '/Im Do', 'Q', ''].join('\n');
    object(id + 1, `<< /Length ${draw.length} >>\nstream\n${draw}endstream`);
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /${filter} /Length ${blob.size} >>\nstream\n`, blob, '\nendstream');
  });
  const xref = length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const pos of offsets.slice(1)) append(String(pos).padStart(10, '0') + ' 00000 n \n');
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

async function encodePage(canvas, ctx) {
  if (typeof CompressionStream === 'function') {
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const rgb = new Uint8Array(width * height * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4) {
      rgb[j++] = rgba[i]; rgb[j++] = rgba[i + 1]; rgb[j++] = rgba[i + 2];
    }
    const stream = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
    return { blob: await new Response(stream).blob(), filter: 'FlateDecode' };
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.98));
  if (!blob || blob.type !== 'image/jpeg') throw new Error('PDF_IMAGE_ENCODING');
  return { blob, filter: 'DCTDecode' };
}

export async function worksheetDrivePdf(root, assertCurrent) {
  const figures = [...root.querySelectorAll('figure.crop-sheet, figure.source-sheet')];
  if (!figures.length) throw new Error('PDF_NO_PAGES');
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  const clear = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); ctx.fillStyle = '#22305a'; };
  const pages = [];
  try {
    for (const figure of figures) {
      assertCurrent();
      clear();
      const surface = figure.querySelector('canvas, img[data-print-page]');
      if (!surface) throw new Error('PDF_MISSING_PAGE');
      const sw = surface.naturalWidth || surface.width, sh = surface.naturalHeight || surface.height;
      if (!sw || !sh) throw new Error('PDF_MISSING_PAGE');
      const note = figure.querySelector('.teacher-print-note p')?.textContent || '';
      ctx.font = '17px Heebo, Arial, sans-serif';
      const lines = note ? wrappedLines(ctx, note) : [];
      const noteRoom = lines.length ? 40 + Math.min(15, lines.length) * 24 : 0;
      const scale = Math.min(contentWidth / sw, (bottom - top - 36 - noteRoom) / sh);
      ctx.drawImage(surface, (width - sw * scale) / 2, top, sw * scale, sh * scale);
      let y = top + sh * scale + 10;
      ctx.font = '15px Heebo, Arial, sans-serif';
      ctx.fillText(figure.querySelector('figcaption')?.textContent || '', width - inset, y, contentWidth);
      if (lines.length) {
        y += 27;
        ctx.font = 'bold 18px Heebo, Arial, sans-serif';
        ctx.fillText('הוראות לתלמיד', width - inset, y);
        y += 28;
        ctx.font = '17px Heebo, Arial, sans-serif';
        for (const line of lines) {
          if (y + 24 > bottom) {
            pages.push(await encodePage(canvas, ctx));
            assertCurrent(); clear(); y = top;
          }
          ctx.fillText(line, width - inset, y); y += 24;
        }
      }
      pages.push(await encodePage(canvas, ctx));
    }
    assertCurrent();
    return imagePdf(pages);
  } finally { canvas.width = canvas.height = 0; }
}
