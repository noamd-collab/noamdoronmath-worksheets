// Native Word text and Office Math. No HTML import, equation images or macros.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const xml = (s) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s;
const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const symbols = { tri: '△', angle: '∠', leq: '≤', geq: '≥', neq: '≠', pm: '±', cdot: '·', times: '×', div: '÷', perp: '⊥', parallel: '∥', npara: '∦', pi: 'π', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', degree: '°', circ: '°', infty: '∞', approx: '≈', sim: '∼', cong: '≅', to: '→', in: '∈', cup: '∪', emptyset: '∅' };
function mathRun(s, plain = false, size) {
  const normal = plain ? '<m:rPr><m:nor/></m:rPr>' : '';
  const direction = plain && /[א-ת]/u.test(s) ? '<w:rtl/><w:lang w:bidi="he-IL"/>' : '<w:rtl w:val="0"/>';
  const fontSize = size === undefined ? '' : `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`;
  return `<m:r>${normal}<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>${fontSize}${direction}</w:rPr><m:t xml:space="preserve">${esc(s)}</m:t></m:r>`;
}

// Word can wrap at any relation sign, leaving a single operand on the next
// line of an RTL answer. Keep short, mixed equality/inequality chains together. Count
// visible symbols, including operators written as macros. Leave structured math breakable.
function shortMixedComparison(source) {
  const linear = source.replace(/\\(times|div|cdot|leq|geq)\b/g, (_, name) => symbols[name]);
  return /^[a-zA-Z0-9 .()+×÷·:−=<>≤≥-]{1,40}$/u.test(linear)
    && linear.includes('=') && /[<>≤≥]/u.test(linear);
}

export function mathXml(input, { size, answer = false } = {}) {
  const mr = (s, plain = false) => mathRun(s, plain, size);
  let s = String(input), i = 0;
  if (s.length > 12000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s)) throw new Error('WORD_MATH_INVALID');
  // Source packages also use Unicode exponents. Feed them through the same
  // script parser so that Word provides a distinct base and exponent field.
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu, power => '^{' + [...power].map(c => digits.indexOf(c)).join('') + '}');
  const group = () => {
    while (s[i] === ' ') i++;
    if (s[i] !== '{') return atom();
    i++; const out = sequence('}');
    if (s[i++] !== '}') throw new Error('WORD_MATH_GROUP');
    return out;
  };
  const atom = () => {
    if (i >= s.length) throw new Error('WORD_MATH_INCOMPLETE');
    const c = s[i++];
    if (c === '{') { i--; return group(); }
    if (c === '\\') {
      const name = /^[A-Za-z]+/.exec(s.slice(i))?.[0];
      if (!name) {
        const literal = s[i++];
        if (!['{', '}', '%', ',', ';', ' ', '_'].includes(literal)) throw new Error('WORD_MATH_MACRO');
        return mr([',', ';', ' '].includes(literal) ? ' ' : literal);
      }
      i += name.length;
      if (name in symbols) return mr(symbols[name]);
      if (name === 'para') return mr('∥');
      if (name === 'f' || name === 'frac' || name === 'd') return `<m:f><m:num>${group()}</m:num><m:den>${group()}</m:den></m:f>`;
      if (name === 'sqrt') return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${group()}</m:e></m:rad>`;
      if (name === 'g') return `<m:d><m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/></m:dPr><m:e>${group()}</m:e></m:d>`;
      if (name === 'rat') return group() + mr(':') + group();
      if (name === 'text' || name === 'mathrm') {
        while (s[i] === ' ') i++;
        if (s[i++] !== '{') throw new Error('WORD_MATH_TEXT');
        const end = s.indexOf('}', i);
        if (end < 0 || /[{}\\]/.test(s.slice(i, end))) throw new Error('WORD_MATH_TEXT');
        const value = s.slice(i, end); i = end + 1; return mr(value, true);
      }
      if (name === 'left' || name === 'right') return '';
      throw new Error('WORD_MATH_UNSUPPORTED_' + name);
    }
    if (c === '/' || c === '⁄') throw new Error('WORD_SLASH_FRACTION');
    if (c === '}' || c === '^' || c === '_') throw new Error('WORD_MATH_SYNTAX');
    // Word otherwise turns an en dash into a minus on save. Keep only
    // the separator literal so both endpoints remain mathematical runs.
    return mr(c, c === '–');
  };
  const sequence = (end = '') => {
    const out = [], brackets = [];
    while (i < s.length && (!end || s[i] !== end)) {
      if (s.startsWith('__', i)) {
        const blank = /^_+/.exec(s.slice(i))[0]; i += blank.length; out.push(mr(blank)); continue;
      }
      if (s[i] === '^' || s[i] === '_') {
        const op = s[i++];
        while (out.at(-1) === mr(' ')) out.pop();
        const base = out.pop(); if (!base) throw new Error('WORD_MATH_SCRIPT');
        const part = group();
        out.push(op === '^' ? `<m:sSup><m:e>${base}</m:e><m:sup>${part}</m:sup></m:sSup>` : `<m:sSub><m:e>${base}</m:e><m:sub>${part}</m:sub></m:sSub>`);
      } else {
        // A power applies to the full number, segment or parenthesized group,
        // including nested fractions, rather than to just its last character.
        if (s[i] === '(' || s[i] === '[') {
          brackets.push({ start: out.length, end: s[i] === '(' ? ')' : ']' });
        }
        const close = brackets.at(-1)?.end === s[i] ? brackets.pop().start : undefined;
        const token = /^(?:\d+(?:\.\d+)?|[A-Z]+)(?= *\^)/.exec(s.slice(i))?.[0];
        if (token) { i += token.length; out.push(mr(token)); }
        else out.push(atom());
        if (close !== undefined && /^ *\^/.test(s.slice(i))) {
          const groupBase = out.splice(close).join('');
          out.push(groupBase);
        }
      }
    }
    // Coalesce only adjacent mathematical runs. A literal separator or
    // unit must not lend its formatting to the following number.
    const suffix = '</m:t></m:r>';
    const prefix = mr('').slice(0, -suffix.length);
    return out.join('').replaceAll(suffix + prefix, (boundary, offset, xml) =>
      xml.startsWith(prefix, xml.lastIndexOf('<m:r>', offset)) ? '' : boundary);
  };
  const content = sequence();
  if (answer && shortMixedComparison(s)) {
    return `<m:oMath><m:box><m:boxPr><m:noBreak m:val="1"/></m:boxPr><m:e>${content}</m:e></m:box></m:oMath>`;
  }
  return `<m:oMath>${content}</m:oMath>`;
}

function textRun(text, { bold = false, size = 24, direction = 'rtl' } = {}) {
  return `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${bold ? '<w:b/><w:bCs/>' : ''}<w:color w:val="000000"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${direction === 'ltr' ? '<w:rtl w:val="0"/>' : '<w:rtl/>'}<w:lang w:val="he-IL" w:bidi="he-IL"/></w:rPr>${String(text).split('\n').map((s) => `<w:t xml:space="preserve">${esc(s)}</w:t>`).join('<w:br/>')}</w:r>`;
}

// Only infer tokens in worksheet content, after renumbering references. Keep
// teacher notes, automatic heading numbers and existing $...$ math untouched.
// Preserve list separators and units, including nonbreaking spaces in Hebrew.
const titleEquation = /\b[A-Za-z]+ *= *[A-Za-z]+\b/g;
// Match a complete range before ordinary number lists. A comma must
// not attach the first endpoint of the next range to the preceding one.
const worksheetToken = /\d+(?:\.\d+)?[%°]?–\d+(?:\.\d+)?[%°]?|\d+(?:\.\d+)?[%°]?(?:[,;] *\d+(?:\.\d+)?[%°]?(?!\d|\.\d|[%°]?–))*|\b(?:[A-Z]+|[a-z])\b|[×+←□△−=÷≤≥≠<>]/gu;

// In worked examples a clause can be a verbal equality, possibly introduced
// by "לפי". Keep the operands, operations and any marked value in one equation.
const wordEquality = /(?:^|[;:]\s+)(?:לפי )?([א-ת]+(?: [א-ת]+)* *= *[א-ת]+(?:[ ×](?:[א-ת]+|\$\d+(?:\.\d+)?\$))*)/gu;
function exampleXml(text, options) {
  const out = [];
  let start = 0;
  for (const match of text.matchAll(wordEquality)) {
    const end = match.index + match[0].length;
    out.push(richXml(text.slice(start, end - match[1].length), options));
    // Word lays out separate math runs left to right, even in a bidi
    // paragraph. Keep the whole Hebrew equality (including its operators
    // and any marked number) in one RTL run inside the editable equation.
    const formula = match[1].replaceAll('$', '');
    out.push('<m:oMath>' + mathRun(formula, true, options.mathSize) + '</m:oMath>');
    start = end;
  }
  out.push(richXml(text.slice(start), options));
  return out.join('');
}

function inlineText(text, options, afterMath) {
  const run = (s, follows) => textRun(follows && /^[.,;:!?]/.test(s) ? '\u2060' + s : s, options);
  const tokens = options.worksheetMath ? worksheetToken : options.headingMath ? titleEquation : null;
  if (!tokens) return run(text, afterMath);
  const out = [];
  let start = 0;
  for (const { 0: token, index } of text.matchAll(tokens)) {
    if (index > start) out.push(run(text.slice(start, index), afterMath));
    out.push(mathXml(token, { size: options.mathSize }));
    afterMath = true;
    start = index + token.length;
  }
  if (!start || start < text.length) out.push(run(text.slice(start), afterMath));
  return out.join('');
}

export function richXml(text, options = {}) {
  const chunks = String(text).replace(/\$\.\s*$/, '$').split('$');
  if (chunks.length % 2 === 0) throw new Error('WORD_UNBALANCED_MATH');
  // A unit can immediately follow a marked value, for example $50$%.
  if (options.worksheetMath) {
    for (let i = 1; i < chunks.length; i += 2) {
      if (/^[%°]/.test(chunks[i + 1])) {
        chunks[i] += chunks[i + 1][0];
        chunks[i + 1] = chunks[i + 1].slice(1);
      }
    }
  }
  return chunks.map((s, i) => i % 2 ? mathXml(s, { size: options.mathSize, answer: options.answer }) : inlineText(s, options, i > 0)).join('');
}

// Exercise text, examples, tables and explanations all use native math,
// including unmarked numbers in elementary worksheets.
function para(text, { heading = false, title = false, keep = false, pageBreak = false, literal = false, worksheetMath = !heading && !title, example = false, answer = false, direction = 'rtl', size } = {}) {
  const render = worksheetMath && example ? exampleXml : richXml;
  const fontSize = size ?? (title ? 36 : heading ? 28 : 24);
  const content = literal
    ? textRun(text, { direction, ...(size === undefined ? {} : { size }) })
    : render(text, { worksheetMath, answer, headingMath: heading || title, bold: heading || title,
      size: fontSize, mathSize: title || heading ? fontSize : size, direction });
  // Word interprets left/right relative to bidi. Logical left is the RTL start.
  // Avoid "start", whose compatibility behavior differs in older readers.
  // pPr children follow the OOXML sequence: keep, page-break, bidi, spacing, jc.
  return `<w:p><w:pPr>${title ? '<w:pStyle w:val="Title"/>' : heading ? '<w:pStyle w:val="Heading1"/>' : ''}${keep || heading ? '<w:keepNext/>' : ''}<w:keepLines/>${pageBreak ? '<w:pageBreakBefore/>' : ''}${direction === 'ltr' ? '<w:bidi w:val="0"/>' : '<w:bidi/>'}<w:spacing w:before="${heading ? 180 : 0}" w:after="120" w:line="300" w:lineRule="auto"/><w:jc w:val="left"/>${size === undefined ? '' : `<w:rPr><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr>`}</w:pPr>${content}</w:p>`;
}

export function tableXml(table, { size, keepAfter = true, worksheetMath = true } = {}) {
  if (!table || !Array.isArray(table.head) || !Array.isArray(table.rows) || !table.head.length || table.head.length > 10) throw new Error('WORD_TABLE');
  const kind = table.kind === undefined ? 'data' : table.kind;
  if (!['data', 'vertical-arithmetic'].includes(kind)) throw new Error('WORD_TABLE_KIND');
  // Legacy data tables retain their RTL column order. Arithmetic columns are
  // stored left-to-right (operator, hundreds, tens, units), never reversed.
  const direction = table.direction === undefined ? (kind === 'vertical-arithmetic' ? 'ltr' : 'rtl') : table.direction;
  if (!['rtl', 'ltr'].includes(direction)) throw new Error('WORD_TABLE_DIRECTION');
  if (kind === 'vertical-arithmetic' && direction !== 'ltr') throw new Error('WORD_TABLE_ARITHMETIC_DIRECTION');
  const rows = [table.head, ...table.rows];
  if (rows.some((row) => !Array.isArray(row) || row.length !== table.head.length)) throw new Error('WORD_TABLE_COLUMNS');
  const weights = table.head.map((_, i) => Math.max(4, ...rows.map(row => String(row[i]).replace(/\\[A-Za-z]+|[${}\s]/g, '').length)));
  const total = weights.reduce((a,b) => a+b, 0), widths = weights.map(w => Math.floor(9780*w/total));
  if (worksheetMath && kind === 'data') {
    // Fixed-width tables need room for a short Hebrew header plus cell margins.
    // In proofs a long explanation must not squeeze the statement's equation.
    const proof = table.head.length === 3 && table.head[1] === 'טענה' && table.head[2] === 'נימוק';
    const minimum = proof ? [960, 3000, 2100] : table.head.map(() => 960);
    if (widths.some((width, i) => width < minimum[i])) {
      const spare = widths.map((width, i) => Math.max(0, width - minimum[i]));
      const totalSpare = spare.reduce((a, b) => a + b, 0);
      const budget = 9780 - minimum.reduce((a, b) => a + b, 0);
      for (let i = 0; i < widths.length; i++) {
        widths[i] = minimum[i] + Math.floor(budget * spare[i] / totalSpare);
      }
      widths[spare.indexOf(Math.max(...spare))] += 9780 - widths.reduce((a, b) => a + b, 0);
    }
  }
  const cellXml = (cell) => para(String(cell), {
    keep: true, size, worksheetMath,
    // A Hebrew heading still reads RTL inside an LTR arithmetic/data table.
    direction: /[\u0590-\u05ff]/.test(String(cell)) ? 'rtl' : direction,
  });
  return `<w:tbl><w:tblPr><w:bidiVisual w:val="${direction === 'rtl' ? 1 : 0}"/><w:tblW w:w="9780" w:type="dxa"/><w:jc w:val="left"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:color="999999"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.map((row, index) => `<w:tr><w:trPr><w:cantSplit/>${!index ? '<w:tblHeader/>' : ''}</w:trPr>${row.map((cell, i) => `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/></w:tcPr>${cellXml(cell)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>${para('', { keep: keepAfter })}`;
}

function imageXml(index, image, label, keepAfter = true) {
  const width = Math.min(480, image.width), height = image.height * width / image.width;
  if (!(width > 0 && height > 0 && height < 700)) throw new Error('WORD_FIGURE_SIZE');
  const cx = Math.round(width * 9525), cy = Math.round(height * 9525);
  return `<w:p><w:pPr>${keepAfter ? '<w:keepNext/>' : ''}<w:keepLines/><w:bidi/><w:spacing w:after="120"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${index}" name="Figure ${index}" descr="${esc(label)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${index}" name="figure.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="image${index}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

// Keep stored ZIP entries deterministic. Yield at block boundaries so the
// fallback for browsers that cannot start a module worker can still repaint.
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (0xedb88320 & -(value & 1));
  return value >>> 0;
});
const zipBlock = 256 * 1024;
function* zipSteps(files) {
  const enc = new TextEncoder(), chunks = [], central = []; let offset = 0;
  const header = (length) => { const bytes = new Uint8Array(length); return [bytes, new DataView(bytes.buffer)]; };
  for (const [path, value] of Object.entries(files)) {
    const name = enc.encode(path), data = typeof value === 'string' ? enc.encode(value) : value;
    let crc = 0xffffffff;
    for (let start = 0; start < data.length; start += zipBlock) {
      const end = Math.min(start + zipBlock, data.length);
      for (let i = start; i < end; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ data[i]) & 255];
      yield;
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    const [local, l] = header(30); l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x800, true); l.setUint16(12, 33, true); l.setUint32(14, crc, true); l.setUint32(18, data.length, true); l.setUint32(22, data.length, true); l.setUint16(26, name.length, true);
    const [cd, d] = header(46); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 33, true); d.setUint32(16, crc, true); d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, name.length, true); d.setUint32(42, offset, true);
    chunks.push(local, name, data); central.push(cd, name); offset += local.length + name.length + data.length;
  }
  const centralSize = central.reduce((n, a) => n + a.length, 0), count = Object.keys(files).length;
  const [end, e] = header(22); e.setUint32(0, 0x06054b50, true); e.setUint16(8, count, true); e.setUint16(10, count, true); e.setUint32(12, centralSize, true); e.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + 22); let at = 0;
  for (const chunk of [...chunks, ...central, end]) {
    for (let i = 0; i < chunk.length; i += zipBlock) {
      const block = chunk.subarray(i, i + zipBlock);
      out.set(block, at); at += block.length;
      yield;
    }
  }
  return out;
}

export function zipFiles(files) {
  const steps = zipSteps(files);
  let result;
  do { result = steps.next(); } while (!result.done);
  return result.value;
}

function checkAbort(signal) {
  if (signal?.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
}

// An older/managed browser can disallow module workers. Keep the same output,
// splitting XML and ZIP work into short slices only on that fallback path.
function timeSlice(signal) {
  let lastYield = performance.now();
  return () => {
    checkAbort(signal);
    if (performance.now() - lastYield < 8) return;
    return new Promise(resolve => setTimeout(() => { lastYield = performance.now(); resolve(); }, 0));
  };
}

async function buildTeacherDocx({ questions, title = 'דף עבודה במתמטיקה', note = '', showLevel = true, includeAnswers = true }, loadImage, pause) {
  if (!Array.isArray(questions) || !questions.length || questions.length > 100 || note.length > 600) throw new Error('WORD_SELECTION');
  const sourceContexts = new Map();
  for (const question of questions) {
    const source = question.worksheetSource, pdfId = String(question.id).split(':')[0];
    if (source !== undefined) {
      if (!source || source.pdfId !== pdfId || !/^[a-f0-9]{32}$/.test(pdfId)
        || !/^[a-f0-9]{64}$/.test(source.sourceSha256) || !/^[a-f0-9]{64}$/.test(source.canonicalSourceSha256)
        || typeof source.instructions !== 'string' || !source.instructions.trim()) throw new Error('WORD_INSTRUCTIONS_SOURCE');
      const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source.instructions)))].map(n => n.toString(16).padStart(2, '0')).join('');
      if (digest !== source.instructionsSha256) throw new Error('WORD_INSTRUCTIONS_CHANGED');
      if (sourceContexts.has(pdfId) && JSON.stringify(sourceContexts.get(pdfId)) !== JSON.stringify(source)) throw new Error('WORD_INSTRUCTIONS_CONFLICT');
      sourceContexts.set(pdfId, source);
      if (!Number.isSafeInteger(question.grade) || question.grade < 1 || question.grade > 6) throw new Error('WORD_CANONICAL_GRADE');
      for (const part of question.items || []) {
        const lines = part.answerLines === undefined ? 0 : part.answerLines;
        if (!Number.isSafeInteger(lines) || lines < 0 || lines > 3) throw new Error('WORD_ANSWER_LINES');
      }
    }
    const figures = new Map();
    for (const part of [question, ...(question.items || [])]) {
      if (part.figures && (source || part.figure || !Array.isArray(part.figures) || part.figures.some(f => f.binding))) {
        throw new Error('WORD_FIGURE_BINDING');
      }
      if (!part.figure?.binding) {
        if (source && part.figure) throw new Error('WORD_FIGURE_BINDING');
        continue;
      }
      const figure = part.figure, binding = figure.binding;
      if (!source || binding.canonicalSourceSha256 !== source.canonicalSourceSha256
        || binding.questionId !== question.canonicalQuestionId || binding.questionSha256 !== question.canonicalQuestionSha256
        || !/^[a-f0-9]{64}$/.test(binding.questionSha256) || !/^[a-f0-9]{64}$/.test(binding.sourceSvgSha256)
        || binding.itemId !== (part === question ? null : part.canonicalItemId)
        || typeof binding.figureId !== 'string' || !binding.figureId
        || figure.url !== `/teachers/word-figures/${figure.sha256}.png`
        || !/^[a-f0-9]{64}$/.test(figure.sha256)) throw new Error('WORD_FIGURE_BINDING');
      const identity = JSON.stringify([figure.url, figure.sha256, binding.sourceSvgSha256, figure.displayWidthPx]);
      if (figures.has(binding.figureId) && figures.get(binding.figureId) !== identity) throw new Error('WORD_FIGURE_CONFLICT');
      figures.set(binding.figureId, identity);
    }
  }
  const numbered = new Map(questions.map((q,i) => [q.id, i+1]));
  for (const [pdfId, source] of sourceContexts) for (const match of source.instructions.matchAll(/(?:ב|מ|ל)?שאלה\s+(\d+)/g)) {
    if (!numbered.has(pdfId + ':' + Number(match[1]))) throw new Error('WORD_CONTEXT_REQUIRED');
  }
  questions = questions.map(q => {
    const pdfId = String(q.id).split(':')[0];
    if ((q.requiredQuestions || []).some(n => !numbered.has(pdfId + ':' + n))) throw new Error('WORD_CONTEXT_REQUIRED');
    const references = Object.entries(q.referenceNotes || {}).filter(([n]) => !numbered.has(pdfId + ':' + n));
    const renumber = (text, answer = false) => String(text || '').replace(/((?:ב|מ|ל)?שאלה\s+)(\d+)/g, (whole, prefix, n) => {
      const target = numbered.get(pdfId + ':' + n);
      if (target) return prefix + target;
      return answer || q.referenceNotes?.[n] ? whole + ' בדף המקור' : whole;
    });
    return {
      ...q, text: renumber(q.text).replace(/שאלות (\d+–\d+)/g, 'שאלות $1 בדף המקור'), references,
      example: q.example && { ...q.example, title: renumber(q.example.title) },
      table: q.table && { ...q.table, rows: q.table.rows.map(row => row.map(cell => renumber(cell))) },
      items: q.items?.map(part => ({ ...part, text: renumber(part.text), answer: renumber(part.answer, true) })),
    };
  });
  const ids = new Set(), files = {}, images = [], body = [];
  body.push(para(title, { title: true }), para('שם התלמיד או התלמידה ____________________    תאריך ______________', { literal: true }));
  if (note) body.push(para(note, { literal: true }));
  const appendContent = (part, seen, size, keepAfter = true) => {
    if (part.example) {
      if (part.example.title) body.push(para(part.example.title, { keep: true, size }));
      for (const line of part.example.lines || []) body.push(para(line, { keep: true, size, example: true }));
    }
    const figures = (part.figure ? [part.figure] : part.figures || []).filter(figure => {
      const key = figure.binding?.figureId || figure.url;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (part.text) body.push(para(part.text, { keep: keepAfter || !!part.table || figures.length > 0, size }));
    if (part.table) body.push(tableXml(part.table, { size, keepAfter: keepAfter || figures.length > 0 }));
    for (const [i, figure] of figures.entries()) {
      images.push({ figure, position: body.length, keepAfter: keepAfter || i < figures.length - 1 });
      body.push('');
    }
  };
  const instructedSources = new Set();
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q.id || ids.has(q.id) || !Array.isArray(q.items) || !q.items.length || (includeAnswers && q.items.some((p) => !p.answer?.trim()))) throw new Error('WORD_INCOMPLETE_ANSWERS');
    ids.add(q.id);
    const pdfId = String(q.id).split(':')[0];
    const canonical = sourceContexts.has(pdfId);
    const size = canonical && q.grade <= 2 ? 32 : undefined;
    if (sourceContexts.has(pdfId) && !instructedSources.has(pdfId)) {
      instructedSources.add(pdfId);
      body.push(para(['הנחיות', q.topic, showLevel ? q.levelLabel : '', q.editionLabel].filter(Boolean).join(' · '), { heading: true, size }));
      const instructions = sourceContexts.get(pdfId).instructions.replace(/((?:ב|מ|ל)?שאלה\s+)(\d+)/g,
        (whole, prefix, n) => prefix + numbered.get(pdfId + ':' + Number(n)));
      // These instructions also carry the renumbered question references.
      body.push(para(instructions, { keep: true, size, worksheetMath: false }));
    }
    body.push(para([`שאלה ${i + 1}`, q.topic, showLevel ? q.levelLabel : '', q.editionLabel].filter(Boolean).join(' · '), { heading: true, size }));
    for (const [n, note] of q.references) {
      body.push(para('משאלה ' + n + ' בדף המקור — ' + note, { keep: true, size }));
    }
    const seen = new Set(); appendContent(q, seen, size);
    const figureQuestion = canonical && [q, ...q.items].some(part => part.figure);
    for (const [partIndex, part] of q.items.entries()) {
      const lines = canonical ? (part.answerLines ?? 0) : 0;
      const moreFigureItems = figureQuestion && partIndex < q.items.length - 1;
      if (pause) await pause();
      appendContent({ ...part, text: part.label ? part.label + '. ' + part.text : part.text }, seen, size,
        !canonical || lines > 0 || moreFigureItems);
      if (canonical) for (let line = 0; line < lines; line++) {
        // Keep every declared writing line with this item, including text/table items.
        // Existing figure grouping stays within this question.
        // Always end the chain before the next selected question.
        body.push(para('________________________________________________', { literal: true, size: 22,
          keep: !!moreFigureItems || line < lines - 1 }));
      }
    }
    if (!canonical) body.push(para('________________________________________________________________', { literal: true }));
  }
  if (includeAnswers) {
    body.push(para('תשובות סופיות', { title: true, pageBreak: true }));
    for (let i = 0; i < questions.length; i++) {
      if (pause) await pause();
      const q = questions[i]; body.push(para([`שאלה ${i + 1}`, q.topic, showLevel ? q.levelLabel : '', q.editionLabel].filter(Boolean).join(' · '), { heading: true }));
      for (const [index, part] of q.items.entries()) {
        if (part.answerTable) body.push(tableXml(part.answerTable));
        body.push(para((part.label ? part.label + '. ' : '') + part.answer, { answer: true, keep: index < q.items.length - 1 }));
      }
    }
  }
  // Reserve positions and relationships in worksheet order; figure downloads
  // may then finish in any order, even for interleaved questions from different topics.
  let next = 0;
  async function fillImages() {
    try {
      while (next < images.length) {
        const index = next++;
        const { figure, position, keepAfter } = images[index];
        const image = await loadImage(figure);
        body[position] = imageXml(index + 1, image, figure.alt || 'השרטוט המקורי של השאלה', keepAfter);
        images[index].bytes = image.bytes;
      }
    } catch (error) {
      next = images.length;
      throw error;
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, images.length) }, fillImages));
  images.forEach((image, index) => { files[`word/media/figure${index + 1}.png`] = image.bytes; });
  const rel = (id, type, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
  files['[Content_Types].xml'] = xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' + ['document','styles','settings','header1','footer1'].map((name) => `<Override PartName="/word/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${{document:'document.main',styles:'styles',settings:'settings',header1:'header',footer1:'footer'}[name]}+xml"/>`).join('') + '</Types>');
  files['_rels/.rels'] = xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rel('document', 'officeDocument', 'word/document.xml') + '</Relationships>');
  files['word/_rels/document.xml.rels'] = xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rel('styles','styles','styles.xml') + rel('settings','settings','settings.xml') + rel('header','header','header1.xml') + rel('footer','footer','footer1.xml') + images.map((_, i) => rel('image' + (i + 1),'image',`media/figure${i + 1}.png`)).join('') + '</Relationships>');
  files['word/document.xml'] = xml(`<w:document ${ns}><w:body>${body.join('')}<w:sectPr><w:headerReference w:type="default" r:id="header"/><w:footerReference w:type="default" r:id="footer"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="907" w:right="1020" w:bottom="907" w:left="1020" w:header="400" w:footer="400"/><w:bidi/></w:sectPr></w:body></w:document>`);
  files['word/styles.xml'] = xml(`<w:styles ${ns}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:rtl/><w:lang w:val="he-IL" w:bidi="he-IL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:bidi/><w:jc w:val="left"/></w:pPr></w:pPrDefault></w:docDefaults>${[['Normal','Normal'],['Title','Title'],['Heading1','heading 1']].map(([id,name]) => `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>${id !== 'Normal' ? '<w:basedOn w:val="Normal"/>' : ''}<w:qFormat/><w:pPr><w:bidi/><w:jc w:val="left"/></w:pPr></w:style>`).join('')}</w:styles>`);
  files['word/settings.xml'] = xml(`<w:settings ${ns}><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><m:mathPr><m:mathFont m:val="Cambria Math"/></m:mathPr><w:themeFontLang w:val="he-IL" w:bidi="he-IL"/></w:settings>`);
  files['word/header1.xml'] = xml(`<w:hdr ${ns}>${para('בס״ד   מתמטיקה · נועם דורון', { literal: true })}</w:hdr>`);
  files['word/footer1.xml'] = xml(`<w:ftr ${ns}><w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr>${textRun('נועם דורון · מתמטיקה  |  ')}<w:fldSimple w:instr="PAGE">${textRun('1')}</w:fldSimple></w:p></w:ftr>`);
  if (!pause) return zipFiles(files);
  const steps = zipSteps(files);
  let result;
  do { await pause(); result = steps.next(); } while (!result.done);
  return result.value;
}

function abortable(promise, signal) {
  checkAbort(signal);
  let stop;
  const aborted = new Promise((_, reject) => {
    stop = () => reject(signal.reason || new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', stop, { once: true });
  });
  return Promise.race([promise, aborted]).finally(() => signal.removeEventListener('abort', stop));
}

const workerName = 'teacher-word-document';
const workerUnavailable = Symbol();
async function buildInWorker(options, loadImage, signal) {
  let worker;
  try {
    worker = new Worker(import.meta.url, { type: 'module', name: workerName });
  } catch {
    return workerUnavailable;
  }
  let started = false;
  try {
    return await abortable(new Promise((resolve, reject) => {
      worker.onerror = event => {
        event.preventDefault();
        if (started) reject(new Error('WORD_WORKER_FAILED'));
        else resolve(workerUnavailable);
      };
      worker.onmessageerror = () => reject(new Error('WORD_WORKER_MESSAGE'));
      worker.onmessage = async ({ data }) => {
        started = true;
        if (data.type === 'figure') {
          try {
            const image = await loadImage(data.figure);
            checkAbort(signal);
            worker.postMessage({ type: 'image', id: data.id, image });
          } catch (error) { reject(error); }
        } else if (data.type === 'error') {
          reject(new Error(data.message));
        } else if (data.type === 'complete') {
          resolve(data.bytes);
        }
      };
      worker.postMessage({ type: 'build', options });
    }), signal);
  } finally { worker.terminate(); }
}

// A dedicated module worker runs this same file, so deployments and cached
// revisions always use one matching XML/ZIP implementation. The small raster
// operations use the page's image decoder and canvas, also available on iPad.
if (typeof self !== 'undefined' && typeof document === 'undefined' && self.name === workerName) {
  const waiting = new Map();
  let nextId = 0;
  self.onmessage = async ({ data }) => {
    if (data.type === 'image') {
      waiting.get(data.id)(data.image);
      waiting.delete(data.id);
      return;
    }
    if (data.type !== 'build') return;
    self.postMessage({ type: 'ready' });
    try {
      const bytes = await buildTeacherDocx(data.options, figure => new Promise(resolve => {
        const id = ++nextId;
        waiting.set(id, resolve);
        self.postMessage({ type: 'figure', id, figure });
      }));
      self.postMessage({ type: 'complete', bytes }, [bytes.buffer]);
    } catch (error) { self.postMessage({ type: 'error', message: error.message }); }
  };
}

export async function createTeacherDocx(selection, loadImage = loadWordFigure) {
  const { signal, questions, title, note, showLevel, includeAnswers } = selection;
  checkAbort(signal);
  const controller = new AbortController();
  const stop = () => controller.abort(signal.reason);
  signal?.addEventListener('abort', stop, { once: true });
  const job = controller.signal;
  const options = { questions, title, note, showLevel, includeAnswers };
  const load = figure => { checkAbort(job); return loadImage(figure, job); };
  try {
    if (typeof window !== 'undefined' && typeof Worker === 'function') {
      const result = await buildInWorker(options, load, job);
      if (result !== workerUnavailable) return result;
    }
    const pause = typeof window !== 'undefined' ? timeSlice(job) : undefined;
    return await abortable(buildTeacherDocx(options, load, pause), job);
  } finally {
    controller.abort();
    signal?.removeEventListener('abort', stop);
  }
}

// Cache only hash-verified, rendered figures; keep retries in this tab cheap
// without retaining an entire textbook worth of images in memory.
const figureCache = new Map();
const pendingByJob = new WeakMap();
const pageSignal = new AbortController().signal;
const cacheLimit = 32 * 1024 * 1024;
let cacheBytes = 0;

export async function loadWordFigure(figure, signal = pageSignal) {
  checkAbort(signal);
  const png = /^\/teachers\/word-figures\/(?:(?:elementary|factoring)\/)?([a-f0-9]{64})\.png$/.exec(figure.url);
  const jpeg = /^\/noam-ai\/section-figures\/([a-f0-9]{64})\.jpg$/.exec(figure.url);
  const svg = /^\/noam-ai\/native\/[A-Za-z0-9_-]+\/[abc]\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.svg$/.test(figure.url);
  if ((!svg && (png || jpeg)?.[1] !== figure.sha256) || !/^[a-f0-9]{64}$/.test(figure.sha256)) throw new Error('WORD_FIGURE_SOURCE');
  const width = Math.min(480, Number(figure.displayWidthPx) || 480);
  if (!(width > 0)) throw new Error('WORD_FIGURE_SIZE');
  const key = figure.sha256 + ':' + width;
  let image = figureCache.get(key);
  if (image) {
    figureCache.delete(key);
    figureCache.set(key, image);
  } else {
    let pending = pendingByJob.get(signal);
    if (!pending) pendingByJob.set(signal, pending = new Map());
    if (!pending.has(key)) {
      const task = rasterFigure(figure, png ? 'image/png' : jpeg ? 'image/jpeg' : 'image/svg+xml', width, signal).then(result => {
        if (!figureCache.has(key) && result.blob.size <= cacheLimit) {
          figureCache.set(key, result);
          cacheBytes += result.blob.size;
          while (cacheBytes > cacheLimit || figureCache.size > 256) {
            const oldest = figureCache.keys().next().value;
            cacheBytes -= figureCache.get(oldest).blob.size;
            figureCache.delete(oldest);
          }
        }
        return result;
      }).finally(() => pending.delete(key));
      pending.set(key, task);
    }
    image = await pending.get(key);
  }
  checkAbort(signal);
  // A fresh view keeps the cached blob immutable if a caller edits its bytes.
  const bytes = new Uint8Array(await abortable(image.blob.arrayBuffer(), signal));
  return { bytes, width: image.width, height: image.height };
}

async function rasterFigure(figure, type, requestedWidth, job) {
  const controller = new AbortController();
  const signal = controller.signal;
  const stop = () => controller.abort(job.reason);
  job.addEventListener('abort', stop, { once: true });
  const timeout = setTimeout(() => controller.abort(new Error('WORD_FIGURE_TIMEOUT')), 30000);
  let url, canvas;
  try {
    const response = await fetch(figure.url, { credentials: 'same-origin', signal });
    if (!response.ok) throw new Error('WORD_FIGURE_FETCH');
    const bytes = await response.arrayBuffer();
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
    checkAbort(signal);
    if (digest !== figure.sha256) throw new Error('WORD_FIGURE_CHANGED');
    let blob = new Blob([bytes], { type });
    url = URL.createObjectURL(blob);
    const image = new Image();
    // Browsers can defer decode() until the tab is visible again. A loaded
    // local blob can be drawn directly even if the teacher switched tabs.
    await abortable(new Promise((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('WORD_FIGURE_DECODE'));
      image.src = url;
    }), signal);
    const width = Math.min(image.naturalWidth, requestedWidth,
      type === 'image/jpeg' ? 660 * image.naturalWidth / image.naturalHeight : Infinity);
    const height = image.naturalHeight * width / image.naturalWidth;
    if (!(width > 0 && height > 0 && height < 700) || image.naturalWidth * image.naturalHeight > 4000000) throw new Error('WORD_FIGURE_SIZE');
    if (type !== 'image/png' || image.naturalWidth > width * 2) {
      canvas = document.createElement('canvas');
      canvas.width = Math.ceil(width * 2);
      canvas.height = Math.ceil(height * 2);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      blob = await abortable(new Promise((resolve, reject) => {
        canvas.toBlob(result => result ? resolve(result) : reject(new Error('WORD_FIGURE_ENCODE')), 'image/png');
      }), signal);
    }
    return { blob, width, height };
  } finally {
    clearTimeout(timeout);
    job.removeEventListener('abort', stop);
    if (url) URL.revokeObjectURL(url);
    if (canvas) { canvas.width = 0; canvas.height = 0; }
  }
}
