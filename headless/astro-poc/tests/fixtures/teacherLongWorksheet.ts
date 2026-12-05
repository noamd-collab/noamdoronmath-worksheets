import { createHash } from 'node:crypto';

const questionsPerTopic = 50;
const figuresPerTopic = 20;
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

// Each exercise and answer has a distinct color marker inside its source crop.
// This lets the test identify all 200 crops on the final printed sheets.
function colorFor(index: number) {
  // Offset each channel separately so grayscale text cannot be counted as a marker.
  return [36, 6, 1].map((place, channel) => 28 + 11 * channel + 35 * (Math.floor(index / place) % 6));
}

function sourcePdf(topic: number) {
  const objects = ['', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const pages: number[] = [];
  for (let page = 0; page < 10; page++) {
    const isAnswer = page >= 5;
    const commands: string[] = [];
    for (let row = 0; row < 10; row++) {
      const q = page % 5 * 10 + row + 1;
      const y = 815 - row * 76;
      const color = colorFor(topic * 100 + (isAnswer ? 50 : 0) + q - 1);
      commands.push(`0 g BT /F1 14 Tf 50 ${y - 14} Td (Topic ${topic + 1} ${isAnswer ? 'answer' : 'question'} ${q}) Tj ET`);
      commands.push(`${color.map(n => (n / 255).toFixed(5)).join(' ')} rg 205 ${y - 22} 16 16 re f`);
      if (!isAnswer && q <= figuresPerTopic) {
        commands.push(`0.1 0.3 0.5 RG 2 w 250 ${y - 25} m 290 ${y - 5} l 320 ${y - 27} l h S`);
      }
    }
    const pageId = objects.length + 1;
    pages.push(pageId);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${pageId + 1} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`);
    const stream = commands.join('\n') + '\n';
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  }
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(n => n + ' 0 R').join(' ')}] >>`;
  let bytes = '%PDF-1.4\n';
  const offsets = ['0000000000 65535 f '];
  objects.forEach((value, i) => {
    offsets.push(String(bytes.length).padStart(10, '0') + ' 00000 n ');
    bytes += `${i + 1} 0 obj\n${value}\nendobj\n`;
  });
  const start = bytes.length;
  bytes += `xref\n0 ${offsets.length}\n${offsets.join('\n')}\ntrailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return Buffer.from(bytes);
}

export function longWorksheet() {
  const pdfs = new Map<string, Buffer>();
  const figures = new Map<string, Buffer>();
  const groups = ['משולשים', 'גאומטריה אנליטית'].map((topic, index) => {
    const pdfId = (index === 0 ? 'a' : 'b').repeat(32);
    const pdfUrl = '/fixture/' + pdfId + '.pdf';
    const pdf = sourcePdf(index);
    pdfs.set(pdfUrl, pdf);
    const sourceSha256 = sha(pdf);
    const questions = Array.from({ length: questionsPerTopic }, (_, i) => {
      const row = { x: .06, y: (30 + (i % 10) * 76) / 842, w: .85, h: .04 };
      return { id: String(i + 1), q: i + 1, part: '', page: Math.floor(i / 10) + 1,
        label: 'שאלה ' + (i + 1), text: 'שאלת בדיקה ' + (i + 1), row, box: row, role: 'exercise' };
    });
    const answerMap = { version: 1, sourceSha256, questions: questions.map(q => ({
      q: q.q, parts: [], crops: [{ ...q.row, page: q.page + 5 }],
    })) };
    const sheet = { mode: 'exercise', grade: 9, topic, level: 'a', levelLabel: 'רמה א׳',
      pdfId, pdfUrl, sourceSha256, title: topic, pageCount: 10, questions, answerMap };
    const manifest = { pdfId, sourceSha256, wholeQuestionGeometry: true, exercises: questions.map(q => ({
      q: q.q, crops: [{ ...q.row, page: q.page }],
    })) };
    const words = questions.map(({ q }) => {
      const tag = (index === 0 ? 'A' : 'B') + String(q).padStart(3, '0');
      let figure;
      if (q <= figuresPerTopic) {
        const url = '/noam-ai/native/fixture/a/' + tag + '.svg';
        const bytes = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
          <path d="M30 710L540 ${15 + q}L1130 700Z" stroke="navy" fill="lightblue"/>
          <text x="400" y="630" font-size="80">${tag}</text></svg>`);
        figures.set(url, bytes);
        figure = { url, sha256: sha(bytes), displayWidthPx: 280, alt: 'תרשים ' + tag };
      }
      return { id: pdfId + ':' + q, q, topic, levelLabel: sheet.levelLabel, text: 'שאלה ' + tag, figure,
        items: [{ label: 'א', text: 'פתרו $x+3=7$.', answer: 'תשובה ' + tag }] };
    });
    return { topicId: index + 2, sheet, words, manifest };
  });
  const topics = groups.map(({ topicId, sheet }) => ({ id: topicId, title: sheet.topic,
    sheets: [{ pdfId: sheet.pdfId, pdfUrl: sheet.pdfUrl, level: sheet.level,
      levelLabel: sheet.levelLabel, title: sheet.title, mode: sheet.mode }] }));
  return { groups, pdfs, figures, catalog: { grades: [{ grade: 9, label: 'כיתה ט׳', band: 'middle', topics }] },
    markerColors: Array.from({ length: 200 }, (_, i) => {
      const [r, g, b] = colorFor(i);
      return (r << 16) | (g << 8) | b;
    }) };
}
