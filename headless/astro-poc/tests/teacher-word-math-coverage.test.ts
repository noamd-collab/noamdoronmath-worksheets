import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { DOMParser } from 'linkedom';
import { createTeacherDocx, loadWordFigure, mathXml, richXml } from '../public/teachers/teacher-word-export.js';
import { unzipStored } from './helpers/teacherWordZip';

type Part = {
  text?: string;
  example?: { title?: string; lines: string[] };
  table?: { head: string[]; rows: string[][] };
};
type Question = Part & { topic: string; items: (Part & { answer: string; answerTable?: Part['table'] })[] };
type Sheet = { questions: Record<string, Question> };

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const ids = Object.keys(read('../../../worksheet-sources/manifest.json').sheets);
const encoded = read('../src/data/teacher-word-content.json');
const sheets: Record<string, Sheet> = JSON.parse(gunzipSync(Buffer.from(encoded.gzipBase64, 'base64')).toString()).sheets;

async function documentXml(questions: Question[]) {
  // Exercise the public DOCX path without fetching or rasterizing diagrams.
  const image = async () => ({ bytes: new Uint8Array([1]), width: 240, height: 120 });
  const bytes = await createTeacherDocx({ questions, title: questions[0].topic, includeAnswers: true }, image);
  return unzipStored(bytes)['word/document.xml'];
}

function sourceFields(part: Part) {
  const { example, table } = part;
  return [example?.title || '', ...(example?.lines || []), part.text || '',
    ...(table ? [table.head, ...table.rows].flat() : [])];
}

// Compare numbered content per paragraph, including each table cell. Keeping the
// boundaries catches numbers moved between rows, examples or answer items.
function digits(text: string) {
  return text.normalize('NFKC').replace(/\D/g, '');
}

function checkEditableNumbers(id: string, xml: string, source: string[]) {
  // Automatic question numbers in headings and page numbers in the separate
  // footer are ordinary text. Everything else is checked per paragraph.
  const actual: string[] = [];
  for (const [paragraph] of xml.matchAll(/<w:p>[\s\S]*?<\/w:p>/g)) {
    if (/<w:pStyle w:val="(?:Title|Heading1)"/.test(paragraph)) continue;
    const plain = [...paragraph.matchAll(/<w:t\b[^>]*>([^<]*)<\/w:t>/g)].map(m => m[1]).join('').replace(/&(?:quot|amp|lt|gt|apos|#39);/g, " ");
    assert.doesNotMatch(plain, /[\d%°=×←□△A-Za-z]/u, id + ' plain text: ' + plain.slice(0, 100));
    const math = [...paragraph.matchAll(/<m:t\b[^>]*>([^<]*)<\/m:t>/g)].map(m => m[1]).join('').replace(/&(?:quot|amp|lt|gt|apos|#39);/g, " ");
    const value = digits(math);
    if (value) actual.push(value);
  }
  assert.deepEqual(actual, source.map(digits).filter(Boolean), id + ' ordered content and answers');
  assert.doesNotMatch(xml, /[⁰¹²³⁴⁵⁶⁷⁸⁹]/u, id);
}

test('all remaining sheets keep exercise, example, table and answer digits in editable math', async () => {
  const verifiedJunior = new Set(ids);
  for (const [id, sheet] of Object.entries(sheets)) {
    if (verifiedJunior.has(id)) continue;
    const questions = Object.values(sheet.questions);
    const body = questions.flatMap(q => [q, ...q.items].flatMap(sourceFields));
    const answers = questions.flatMap(q => q.items.flatMap(({ answerTable, answer }) =>
      answerTable ? [...answerTable.head, ...answerTable.rows.flat(), answer] : [answer]));
    checkEditableNumbers(id, await documentXml(questions), [...body, ...answers]);
  }
});

test('all 576 junior sheets keep every digit in order in editable math, including all 42 Unicode powers', async () => {
  assert.equal(ids.length, 576);
  const totals = { originalFormulas: 0, questions: 0, answers: 0, unicodePowers: 0, powers: 0, fractions: 0, radicals: 0 };
  for (const id of ids) {
    const questions = Object.values(sheets[id].questions);
    const answers = questions.flatMap(q => q.items.map(item => item.answer));
    const source = [...questions.flatMap(q => [q, ...q.items].flatMap(sourceFields)), ...answers];
    const xml = await documentXml(questions);
    checkEditableNumbers(id, xml, source);
    // Inference may add equations but must preserve the original tagged math in
    // source order. A numeric run such as $360$ can be part of a verbal equation.
    const angle = 'הזווית המרכזית = השכיחות היחסית כפול $360$ מעלות';
    let cursor = 0;
    for (const text of source) {
      for (const [, expression, unit] of text.matchAll(/\$([^$]+)\$([%°]?)/g)) {
        // In the RTL example the tagged value is inside a single Hebrew
        // math run. Check the full text in order, including both operands.
        const runs = expression === '360' && text.includes(angle)
          ? '<m:t xml:space="preserve">' + angle.replaceAll('$', '') + '</m:t>'
          : mathXml(expression + unit).slice('<m:oMath>'.length, -'</m:oMath>'.length);
        const at = xml.indexOf(runs, cursor);
        assert.ok(at >= 0, id + ' changed or reordered formula ' + expression);
        cursor = at + runs.length;
        totals.originalFormulas++;
      }
    }
    const expected = source.flatMap(text => [...text.matchAll(/([a-zA-Z]+|\d+|\([^()]+\))([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gu)]
      .map(m => [m[1], m[2].normalize('NFKC')]));
    if (expected.length) {
      // These source sheets use Unicode powers exclusively. Verify the actual
      // base field, including CH, 25 and the full (x−3).
      const dom = new DOMParser().parseFromString(xml, 'text/xml');
      const powers = [...dom.getElementsByTagName('m:sSup')].map(power => [
        power.getElementsByTagName('m:e')[0].textContent,
        power.getElementsByTagName('m:sup')[0].textContent,
      ]);
      assert.deepEqual(powers, expected, id + ' power bases and exponents');
    }
    totals.questions += questions.length;
    totals.answers += answers.length;
    totals.unicodePowers += expected.length;
    totals.powers += (xml.match(/<m:sSup>/g) || []).length;
    totals.fractions += (xml.match(/<m:f>/g) || []).length;
    totals.radicals += (xml.match(/<m:rad>/g) || []).length;
  }
  assert.deepEqual(totals, { originalFormulas: 71462, questions: 5268, answers: 17904, unicodePowers: 42, powers: 3193, fractions: 3633, radicals: 878 });
});

async function sample(id: string, number: number) {
  const xml = await documentXml([sheets[id].questions[number]]);
  return new DOMParser().parseFromString(xml, 'text/xml');
}
function equations(node: Pick<ParentNode, 'querySelectorAll'>) {
  return [...node.querySelectorAll('m\\:oMath')].map(el => el.textContent);
}

test('grade 6 approved answer explanations keep all 22 previously unmarked numbers in Office Math', async () => {
  const approved: { question: Question }[] = read('../src/data/teacher-word-approved-g6.json').questions;
  const xml = await documentXml(approved.map(row => row.question));
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const paragraphs = [...doc.getElementsByTagName('w:p')];
  const answers = paragraphs.slice(paragraphs.findIndex(p => p.textContent === 'תשובות סופיות') + 1)
    .filter(p => !p.getElementsByTagName('w:pStyle').length);
  const items = approved.flatMap(row => row.question.items);
  assert.equal(answers.length, items.length);
  const plainNumbers: string[] = [];
  for (const [i, p] of answers.entries()) {
    const { answer } = items[i];
    const numbers = answer.replace(/\$[^$]+\$/g, '').match(/\d+(?:\.\d+)?/g) || [];
    plainNumbers.push(...numbers);
    const plain = [...p.getElementsByTagName('w:t')].map(t => t.textContent).join('');
    assert.doesNotMatch(plain, /\d/);
    const values = equations(p);
    assert.equal(digits(values.join('')), digits(answer));
    assert.equal(values.length, numbers.length + (answer.match(/\$[^$]+\$/g) || []).length);
  }
  assert.equal(plainNumbers.length, 22);
  assert.deepEqual(equations(answers[0]).slice(1), ['14', '28', '15', '25', '1', '3', '5', '2', '3', '10']);
  assert.equal(answers[0].getElementsByTagName('m:f').length, 1);
});

test('elementary examples, question text, tables and solutions share editable numbers without changing notes', async () => {
  const question = {
    id: 'b'.repeat(32) + ':1', grade: 3, topic: 'חיסור', levelLabel: 'רמה א׳',
    text: 'חסרו 135 מ־452.',
    example: { title: 'דוגמה 1', lines: ['תחילה 52 יחידות.'] },
    table: { kind: 'vertical-arithmetic', head: ['', 'מאות', 'עשרות', 'יחידות'],
      rows: [['', '4', '5', '2'], ['−', '1', '3', '5']] },
    items: [{ label: 'א', text: 'כמה נשאר אחרי 2 שלבים?', answer: 'נותרו 317 יחידות.' }],
  };
  for (const includeAnswers of [false, true]) {
    const bytes = await createTeacherDocx({ questions: [question], note: 'לשיעור 12', includeAnswers });
    const doc = new DOMParser().parseFromString(unzipStored(bytes)['word/document.xml'], 'text/xml');
    assert.deepEqual(equations(doc), ['1', '52', '135', '452', '4', '5', '2', '−', '1', '3', '5', '2',
      ...(includeAnswers ? ['317'] : [])]);
    const plain = [...doc.getElementsByTagName('w:t')].map(t => t.textContent).join('');
    assert.match(plain, /לשיעור 12/);
    assert.match(plain, /שאלה 1/);
    assert.equal(doc.getElementsByTagName('w:bidiVisual')[0].getAttribute('w:val'), '0');
    assert.equal(plain.includes('תשובות סופיות'), includeAnswers);
  }
});

test('Word checks the paths and content digests of elementary and factoring crops before decoding', async t => {
  const sha256 = 'a'.repeat(64);
  const request = t.mock.method(globalThis, 'fetch', async () => new Response('not the original crop'));
  const url = (dir: string) => '/teachers/word-figures/' + dir + '/' + sha256 + '.png';
  for (const dir of ['other', 'elementary/..', 'factoring/subdir']) {
    await assert.rejects(loadWordFigure({ url: url(dir), sha256 }), /WORD_FIGURE_SOURCE/);
  }
  for (const dir of ['elementary', 'factoring']) {
    await assert.rejects(loadWordFigure({ url: url(dir), sha256: 'b'.repeat(64) }), /WORD_FIGURE_SOURCE/);
    await assert.rejects(loadWordFigure({ url: url(dir), sha256 }), /WORD_FIGURE_CHANGED/);
  }
  assert.equal(request.mock.callCount(), 2);
});

test('linear equations in the title and both question headings remain editable', async () => {
  const doc = await sample('6290d714f59943bfbfa4bb66afe7d110', 1);
  const titles = [...doc.getElementsByTagName('w:p')].filter(p => p.textContent?.includes('שיפוע וישר'));
  assert.equal(titles.length, 3);
  for (const p of titles) assert.deepEqual(equations(p), ['y=mx']);
});

test('Hebrew verbal equations preserve their words and mathematical operators together in Office Math', async () => {
  const cases = [
    ['118a99e943454534aad8a32f3a7daad3', 2, 'מרחק=מהירות×זמן'],
    ['67785355a263444f831fbce6431ef939', 2, 'שכיחות יחסית = שכיחות חלקי מספר הנתונים הכולל'],
    ['67785355a263444f831fbce6431ef939', 2, 'הזווית המרכזית = השכיחות היחסית כפול 360 מעלות'],
    ['67785355a263444f831fbce6431ef939', 8, 'שכיחות יחסית = שכיחות חלקי מספר הנתונים הכולל'],
    ['b9b1db69377a4d88a09b5e007e437313', 2, 'שכיחות יחסית = שכיחות חלקי מספר הנתונים הכולל'],
    ['b9b1db69377a4d88a09b5e007e437313', 2, 'הזווית המרכזית = השכיחות היחסית כפול 360 מעלות'],
    ['67785355a263444f831fbce6431ef939', 13, 'שכיחות יחסית = מספר ההצלחות חלקי מספר הניסיונות'],
  ] as const;
  for (const [id, number, text] of cases) {
    const doc = await sample(id, number);
    const formula = [...doc.getElementsByTagName('m:oMath')].find(eq => eq.textContent === text);
    assert.ok(formula, text);
    // Word displays the equation runs in LTR order even when the paragraph
    // has w:bidi. Splitting at =, × or a numeral reverses the operands.
    assert.equal(formula.getElementsByTagName('m:r').length, 1, text);
    assert.equal(formula.getElementsByTagName('m:t').length, 1, text);
    assert.equal(formula.getElementsByTagName('m:nor').length, 1, text);
    const rtl = formula.getElementsByTagName('w:rtl')[0];
    assert.ok(rtl && !rtl.hasAttribute('w:val'), text);
    assert.equal(formula.getElementsByTagName('w:lang')[0].getAttribute('w:bidi'), 'he-IL', text);
  }
});

test('numeric answers, percentages, table cells and inline fractions keep their math boundaries', async () => {
  const numeric = await sample('770cbafac9ae4a4f8238b779f8f6eb6f', 1);
  const answer = [...numeric.getElementsByTagName('w:p')].find(p => p.textContent === 'ב. 85');
  assert.ok(answer);
  assert.deepEqual(equations(answer), ['85']);
  const percent = await sample('25ac5e70e90641f68cc0ca93530d6b46', 5);
  const key = [...percent.getElementsByTagName('w:p')].filter(p => /^[אב]\. \d+%/.test(p.textContent || ''));
  assert.deepEqual(key.map(equations), [['40%'], ['30%']]);
  const table = await sample('02768a8216e04f3cb2ef06e168d2fb3d', 5);
  assert.deepEqual(equations(table.getElementsByTagName('w:tbl')[0]), ['1', '3', '2', '6', '3', '−5']);
  const mixed = await sample('034912232f7f4b61a14e237c76ae8268', 1);
  const stem = [...mixed.getElementsByTagName('w:p')].find(p => p.textContent?.startsWith('בשלוש קבוצות'));
  assert.ok(stem);
  assert.deepEqual(equations(stem), ['92', 'x', '32', '4']);
  assert.equal(stem.getElementsByTagName('m:num')[0].textContent, '3');
  assert.equal(stem.getElementsByTagName('m:den')[0].textContent, '2');
});

test('a bracketed expression forms the entire base and a marked percentage keeps its unit', async () => {
  const xml = mathXml('[(−3) \\cdot 2]^4');
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  assert.equal(doc.getElementsByTagName('m:e')[0].textContent, '[(−3) · 2]');
  assert.equal(doc.getElementsByTagName('m:sup')[0].textContent, '4');
  const percentages = await sample('b9b1db69377a4d88a09b5e007e437313', 3);
  const stem = [...percentages.getElementsByTagName('w:p')].find(p => p.textContent?.startsWith('במאפייה'));
  assert.ok(stem);
  assert.deepEqual(equations(stem), ['50%', '30%', '20%', '60']);
});

test('short Hebrew headers and proof equations retain space beside long explanations', async () => {
  const doc = await sample('b1e2fc9246c24ab5a2893fb47edab594', 2);
  const table = doc.getElementsByTagName('w:tbl')[0];
  const widths = [...table.getElementsByTagName('w:gridCol')].map(c => Number(c.getAttribute('w:w')));
  assert.equal(widths.length, 3);
  assert.equal(widths.reduce((a, b) => a + b, 0), 9780);
  assert.ok(widths[0] >= 960 && widths[1] >= 3000 && widths[2] >= 2100);
  for (const row of table.getElementsByTagName('w:tr')) {
    assert.deepEqual([...row.getElementsByTagName('w:tcW')].map(c => Number(c.getAttribute('w:w'))), widths);
  }
});

test('Word keeps en dashes literal and both range endpoints editable in the same equation', async () => {
  for (const text of ['6–8', '32°–40°', 'A–C–E']) {
    const doc = new DOMParser().parseFromString(mathXml(text), 'text/xml');
    const math = doc.getElementsByTagName('m:oMath');
    assert.equal(math.length, 1);
    const runs = [...math[0].getElementsByTagName('m:r')];
    assert.deepEqual(runs.map(run => run.textContent), text.split(/(–)/));
    for (const run of runs) {
      assert.equal(run.getElementsByTagName('m:nor').length, run.textContent === '–' ? 1 : 0);
    }
  }
  assert.doesNotMatch(mathXml('6-8'), /m:nor/);
  assert.doesNotMatch(mathXml('6−8'), /m:nor/);
  const doc = await sample('3751febc9e2e43dba6bbab3e65631fbe', 1);
  const lists = [...doc.getElementsByTagName('w:p')].filter(p => p.textContent?.includes('0–3'));
  assert.equal(lists.length, 2);
  for (const list of lists) {
    assert.deepEqual(equations(list).filter(t => t?.includes('–')), ['0–3', '4–6', '7–9']);
  }
});

test('a list stops before the next range, including degree and percent units', () => {
  for (const unit of ['', '°', '%']) {
    const list = `2${unit}, 4${unit}`;
    const range = `6${unit}–8${unit}`;
    const runs = richXml(`${list}, ${range}.`, { worksheetMath: true });
    const doc = new DOMParser().parseFromString(`<p>${runs}</p>`, 'text/xml');
    assert.deepEqual(equations(doc), [list, range]);
  }
});
