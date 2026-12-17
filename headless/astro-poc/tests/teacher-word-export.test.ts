import test from 'node:test';
import assert from 'node:assert/strict';
import { collectRequiredQuestions } from '../scripts/build-teacher-word-bank.mjs';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { DOMParser } from 'linkedom';
import { unzipStored } from './helpers/teacherWordZip';
import { createTeacherDocx, mathXml, richXml, tableXml, zipFiles } from '../public/teachers/teacher-word-export.js';
import { selectWordQuestions } from '../src/lib/teacherWordSelection';

// A citation may span both text and native equation runs.
function visibleText(xml: string) {
  return new DOMParser().parseFromString(xml, 'text/xml').documentElement.textContent ?? '';
}

const encoded = JSON.parse(readFileSync(new URL('../src/data/teacher-word-content.json', import.meta.url), 'utf8'));
const bank = JSON.parse(gunzipSync(Buffer.from(encoded.gzipBase64, 'base64')).toString());
const fixture = (id = 'a'.repeat(32) + ':2') => ({ id, q: 2, topic: 'שברים', levelLabel: 'רמה א׳', text: 'חשבו $x^2 + \\f{1}{2}$.', items: [
  { label: 'א', text: 'נתון $x=3$.', answer: '$\\f{19}{2}$' },
  { label: 'ב', text: 'נתון $x=4$.', answer: '$\\f{33}{2}$' },
] });

test('Word file contains editable equations and all selected answers after the questions, with RTL paragraphs', async () => {
  const files = unzipStored(await createTeacherDocx({ questions: [fixture()], note: '<בדיקה> $literal$' }, () => { throw Error('no figures'); }));
  const document = files['word/document.xml'];
  assert.ok(document.indexOf('תשובות סופיות') > document.indexOf('נתון'));
  assert.equal((document.match(/<m:f>/g) || []).length, 3);
  assert.equal((document.match(/<m:sSup>/g) || []).length, 1);
  assert.ok(document.includes('&lt;בדיקה&gt; $literal$'));
  assert.equal(Object.keys(files).some((x) => x.includes('media')), false);
  const dom = new DOMParser().parseFromString(document, 'text/xml');
  for (const p of dom.getElementsByTagName('w:p')) {
    assert.equal(p.getElementsByTagName('w:bidi').length, 1);
    assert.equal(p.getElementsByTagName('w:jc')[0].getAttribute('w:val'), 'left'); // RTL start in Word.
  }
  assert.ok(files['word/header1.xml'].includes('בס״ד'));
  assert.ok(files['word/settings.xml'].includes('he-IL'));
  assert.ok(!files['word/settings.xml'].includes('documentProtection'));
  assert.ok(!document.includes('altChunk'));
});

test('keep compact mixed comparisons together in RTL answers without changing their editable math', async () => {
  const long = '5 \\times 5.4 = 27 < 28.35 < 29.7 = 5.5 \\times 5.4';
  const short = 'y=7>1';
  const question = { ...fixture(), items: [
    { text: 'חשבו $' + long + '$', answer: 'הבדיקה $' + long + '$ ממקמת את המנה בין האומדנים.' },
    { text: 'בדקו $' + short + '$', answer: 'נמצאת על ההמשך שלה ($' + short + '$).' },
  ] };
  const exportXml = async (includeAnswers: boolean) =>
    unzipStored(await createTeacherDocx({ questions: [question], includeAnswers }))['word/document.xml'];
  const xml = await exportXml(true);
  const answers = xml.slice(xml.indexOf('תשובות סופיות'));
  assert.doesNotMatch(await exportXml(false), /<m:box>/);
  assert.doesNotMatch(xml.slice(0, xml.indexOf('תשובות סופיות')), /<m:box>/);
  assert.equal((answers.match(/<m:noBreak /g) || []).length, 2);
  for (const formula of [long, short]) {
    const runs = mathXml(formula).slice('<m:oMath>'.length, -'</m:oMath>'.length);
    assert.ok(answers.includes('<m:oMath><m:box><m:boxPr><m:noBreak m:val="1"/></m:boxPr><m:e>'
      + runs + '</m:e></m:box></m:oMath>'));
  }
  assert.ok(visibleText(xml).includes('נמצאת על ההמשך שלה (y=7>1).'));
  assert.ok(visibleText(xml).includes('הבדיקה 5 × 5.4 = 27 < 28.35 < 29.7 = 5.5 × 5.4 ממקמת'));
});

test('leave wide formulas, structured fractions, single equations and table cells breakable', () => {
  for (const s of ['x=1', 'x>1', 'x=y=z', 'x=\\f{3}{2}>1', 'x=1>' + '1234567890'.repeat(4)]) {
    assert.equal(mathXml(s, { answer: true }), mathXml(s));
  }
  assert.doesNotMatch(tableXml({ head: ['נתון'], rows: [['$y=7>1$']] }), /<m:box>/);
  assert.match(mathXml('x=2\\geq 1', { answer: true }), /<m:noBreak /);
});

test('legacy and explicit data tables preserve source cells and select their declared column direction', () => {
  const cells = { head: ['שם', 'מספר'], rows: [['נועם', '12']] };
  for (const [metadata, expected] of [
    [{}, '1'], [{ kind: 'data', direction: 'rtl' }, '1'], [{ kind: 'data', direction: 'ltr' }, '0'],
  ] as const) {
    const dom = new DOMParser().parseFromString(tableXml({ ...cells, ...metadata }), 'text/xml');
    assert.equal(dom.getElementsByTagName('w:bidiVisual')[0].getAttribute('w:val'), expected);
    const rows = [...dom.getElementsByTagName('w:tr')].map(row =>
      [...row.getElementsByTagName('w:tc')].map(cell => cell.textContent));
    assert.deepEqual(rows, [cells.head, ...cells.rows]);
    assert.equal(dom.getElementsByTagName('w:tc')[0].getElementsByTagName('w:bidi')[0].getAttribute('w:val'), null);
  }
});

test('editable vertical subtraction keeps hundreds, tens and units LTR while Hebrew headings and the document stay RTL', async () => {
  const table = {
    kind: 'vertical-arithmetic', direction: 'ltr', head: ['', 'מאות', 'עשרות', 'יחידות'],
    rows: [['', '4', '5', '2'], ['−', '1', '3', '7'], ['', '3', '1', '5']],
  };
  const question = { ...fixture(), text: 'פתרו בטור:', table, items: [{ label: '', text: '', answer: '$315$' }] };
  const files = unzipStored(await createTeacherDocx({ questions: [question] }));
  const dom = new DOMParser().parseFromString(files['word/document.xml'], 'text/xml');
  const tbl = dom.getElementsByTagName('w:tbl')[0];
  assert.equal(tbl.getElementsByTagName('w:bidiVisual')[0].getAttribute('w:val'), '0');
  const rows = [...tbl.getElementsByTagName('w:tr')];
  assert.deepEqual(rows.map(row => [...row.getElementsByTagName('w:tc')].map(cell => cell.textContent)), [table.head, ...table.rows]);
  for (const row of rows.slice(1)) for (const cell of row.getElementsByTagName('w:tc')) {
    assert.equal(cell.getElementsByTagName('w:bidi')[0].getAttribute('w:val'), '0');
    assert.equal(cell.getElementsByTagName('w:rtl')[0].getAttribute('w:val'), '0');
  }
  for (const cell of [...rows[0].getElementsByTagName('w:tc')].slice(1)) {
    assert.equal(cell.getElementsByTagName('w:bidi')[0].getAttribute('w:val'), null);
    assert.equal(cell.getElementsByTagName('w:rtl')[0].getAttribute('w:val'), null);
  }
  assert.ok(files['word/styles.xml'].includes('<w:pPr><w:bidi/><w:jc w:val="left"/>'));
  assert.ok(files['word/document.xml'].includes('<w:bidi/></w:sectPr>'));
  assert.equal(Object.keys(files).some(path => path.includes('/media/')), false);
  assert.ok(files['word/document.xml'].includes('תשובות סופיות'));
  assert.ok(tableXml({ ...table, direction: undefined }).includes('<w:bidiVisual w:val="0"/>'));
});

test('unsupported table metadata and RTL arithmetic fail before an incorrect Word layout is emitted', () => {
  const table = { head: ['מספר'], rows: [['12']] };
  assert.throws(() => tableXml({ ...table, direction: 'auto' }), /WORD_TABLE_DIRECTION/);
  assert.throws(() => tableXml({ ...table, direction: null }), /WORD_TABLE_DIRECTION/);
  assert.throws(() => tableXml({ ...table, kind: 'diagram' }), /WORD_TABLE_KIND/);
  assert.throws(() => tableXml({ ...table, kind: 'vertical-arithmetic', direction: 'rtl' }), /WORD_TABLE_ARITHMETIC_DIRECTION/);
  assert.throws(() => tableXml({ ...table, rows: [['12', '13']] }), /WORD_TABLE_COLUMNS/);
});

test('selection is strict, deduplicates source/question, keeps same number at other levels, and rejects partial output', () => {
  const entries = Object.entries(bank.sheets).slice(0, 2) as [string, any][];
  const selection = entries.map(([pdfId, sheet]) => ({ pdfId, sourceSha256: sheet.sourceSha256, q: Number(Object.keys(sheet.questions)[0]) }));
  const selected = selectWordQuestions(bank, [...selection, selection[0]]);
  assert.equal(selected.questions.length, 2); assert.deepEqual(selected.missing, []);
  const missing = selectWordQuestions(bank, [...selection, { pdfId: '0'.repeat(32), sourceSha256: '0'.repeat(64), q: 1 }]);
  assert.equal(missing.questions.length, 0); assert.equal(missing.missing.length, 1);
  assert.throws(() => selectWordQuestions(bank, []));
  assert.throws(() => selectWordQuestions(bank, [{ ...selection[0], q: '1' }]));
  assert.throws(() => selectWordQuestions(bank, [{ ...selection[0], pdfId: '../private' }]));
  assert.equal(selectWordQuestions(bank, [{ ...selection[0], sourceSha256: '0'.repeat(64) }]).missing.length, 1);
});

test('missing answer, duplicate question, malformed math and unsupported conversion fail rather than produce incomplete Word', async () => {
  await assert.rejects(createTeacherDocx({ questions: [{ ...fixture(), items: [{ label: 'א', text: 'בדיקה', answer: '' }] }] }));
  await assert.rejects(createTeacherDocx({ questions: [fixture(), fixture()] }));
  assert.throws(() => richXml('נתון $x'), /UNBALANCED/);
  assert.throws(() => mathXml('1/2'), /SLASH/);
  assert.throws(() => mathXml('\\unknown{x}'), /UNSUPPORTED/);
  const nested = mathXml('\\d{\\f{1}{2}}{\\sqrt{3}}');
  assert.equal((nested.match(/<m:f>/g) || []).length, 2);
  assert.ok(nested.includes('<m:rad>'));
  assert.ok(mathXml('___ + x_1^2').includes('___'));
});

test('every included source has every question and subpart and all public text/formulas convert without fallback', () => {
  let count = 0;
  const juniors = { sheets: 0, questions: 0, parts: 0, examples: 0, tables: 0, diagrams: 0 };
  const approved = JSON.parse(readFileSync(new URL('../src/data/teacher-word-approved-g6.json', import.meta.url), 'utf8'));
  assert.equal(approved.questions.length, 10);
  for (const row of approved.questions) {
    const sheet = bank.sheets[row.pdfId];
    assert.equal(sheet.sourceSha256, row.sourceSha256);
    const { requiredQuestions, ...question } = sheet.questions[row.question.q];
    assert.deepEqual(question, row.question);
    assert.deepEqual(requiredQuestions, []);
  }
  const retired = JSON.parse(readFileSync(new URL('../src/data/retired-junior-worksheet-redirects.json', import.meta.url), 'utf8'));
  assert.ok(Object.keys(bank.sheets).every(id => !Object.hasOwn(retired, id)));
  for (const [pdfId, sheet] of Object.entries(bank.sheets) as [string, any][]) {
    const source = JSON.parse(readFileSync(new URL(`../public/teachers/sheets/${pdfId}.json`, import.meta.url), 'utf8'));
    assert.equal(sheet.sourceSha256, source.sourceSha256);
    if (source.juniorEdition) {
      juniors.sheets++;
      assert.equal(sheet.answerSourceSha256, source.answerSourceSha256);
    }
    assert.deepEqual(Object.keys(sheet.questions).map(Number).sort((a,b)=>a-b), [...new Set(source.questions.map((q:any)=>q.q))].sort((a:any,b:any)=>a-b));
    for (const question of Object.values(sheet.questions) as any[]) {
      if (source.juniorEdition) {
        const parts = source.answerMap.questions.find((p:any) => p.q === question.q).parts;
        assert.deepEqual(question.items.map((p:any) => p.label), parts);
        const alone = selectWordQuestions(bank, [{ pdfId, sourceSha256: source.sourceSha256, q: question.q }]);
        assert.equal(alone.questions.length, 1, question.id);
        juniors.questions++;
        juniors.parts += parts.length;
        juniors.examples += Number(!!question.example);
        juniors.tables += Number(!!question.table);
        juniors.diagrams += question.figure ? 1 : question.figures?.length || 0;
      } else {
        const originalParts = source.questions.filter((q:any)=>q.q===question.q).map((q:any)=>q.part).filter(Boolean);
        const labels = question.items.map((p:any)=>p.label).filter(Boolean);
        if (!originalParts.length && labels.length) {
          const answer = source.answerMap.questions.find((p:any) => p.q === question.q);
          assert.deepEqual(labels, answer.parts);
        } else assert.deepEqual(new Set(labels), new Set(originalParts));
      }
      for (const part of [question, ...question.items]) {
        if (part !== question) assert.ok(part.answer.trim());
        for (const text of [part.text,part.answer,part.example?.title,...(part.example?.lines||[]),...(part.table?.head||[]),...(part.table?.rows?.flat()||[])].filter(Boolean)) assert.doesNotThrow(()=>richXml(text), question.id);
      }
      count++;
    }
  }
  assert.deepEqual(juniors, { sheets: 576, questions: 5268, parts: 17904, examples: 1072, tables: 468, diagrams: 2480 });
  assert.equal(count, encoded.questions); assert.equal(Object.keys(bank.sheets).length, encoded.sheets);
});

test('a referenced exercise must be explicitly selected and its reference follows the Word numbering', async () => {
  // Exercise the original dependency proof independently of the active bank.
  const pdfId = '5613be2eafda43008092bceb6c01e1cd';
  const sheet = JSON.parse(readFileSync(new URL(`../../../tools/teacher-word-content/sources/${pdfId}.json`, import.meta.url), 'utf8'));
  assert.equal(bank.sheets[pdfId], undefined);
  const proof = { sheets: { [pdfId]: sheet } };
  sheet.questions[15].requiredQuestions = collectRequiredQuestions(sheet.questions[15], sheet.questions);
  const request = (q:number) => ({ pdfId, sourceSha256: sheet.sourceSha256, q });
  const alone = selectWordQuestions(proof, [request(15)]);
  assert.equal(alone.questions.length, 0); assert.ok(alone.required.some(q=>q.q===10));
  const selected = selectWordQuestions(proof, [request(10),request(15)]);
  assert.equal(selected.questions.length, 2);
  const files = unzipStored(await createTeacherDocx({questions:selected.questions},()=>{throw Error('no figures');}));
  assert.ok(visibleText(files['word/document.xml']).includes('בשאלה 1'));
  assert.ok(!visibleText(files['word/document.xml']).includes('בשאלה 10'));
});

test('stored ZIP local and central records agree with the CRC-32 check value', () => {
  const zip = Buffer.from(zipFiles({ 'word/check.txt': '123456789' }));
  const central = zip.readUInt32LE(zip.length - 6);
  assert.equal(zip.readUInt32LE(14), 0xcbf43926);
  assert.equal(zip.readUInt32LE(central), 0x02014b50);
  assert.equal(zip.readUInt32LE(central + 16), 0xcbf43926);
  assert.equal(unzipStored(zip)['word/check.txt'], '123456789');
});

test('a 100-question mixed-topic document loads forty figures four at a time and preserves selection order', async () => {
  const questions = Array.from({ length: 100 }, (_, i) => ({
    ...fixture(i.toString(16).padStart(32, '0') + ':1'),
    topic: 'נושא ' + (i % 5),
    figure: i < 40 ? { url: '/figure-' + i, alt: 'שרטוט ' + i } : undefined,
  }));
  let active = 0, peak = 0;
  const completed: number[] = [];
  const files = unzipStored(await createTeacherDocx({ questions }, async (figure: { url: string }) => {
    const n = Number(figure.url.slice('/figure-'.length));
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, n === 0 ? 20 : 0));
    active--;
    completed.push(n);
    return { bytes: new Uint8Array([n]), width: 100, height: 100 };
  }));
  assert.equal(peak, 4);
  assert.equal(completed.length, 40);
  assert.notEqual(completed[0], 0);
  assert.equal(Object.keys(files).filter(name => name.startsWith('word/media/')).length, 40);
  const pictures = Array.from(files['word/document.xml'].matchAll(/<wp:docPr id="(\d+)" name="Figure \d+" descr="שרטוט (\d+)"/g));
  assert.deepEqual(pictures.map(picture => [Number(picture[1]), Number(picture[2])]),
    Array.from({ length: 40 }, (_, i) => [i + 1, i]));
  for (let i = 0; i < 40; i++) assert.equal(files['word/media/figure' + (i + 1) + '.png'].charCodeAt(0), i);
  assert.ok(files['word/document.xml'].includes('שאלה 100'));
  assert.ok(files['word/document.xml'].includes('תשובות סופיות'));
});

test('cancelling the document stops a pending figure load without producing a partial file', async () => {
  const abort = new AbortController();
  const question = { ...fixture(), figure: { url: '/fixture' } };
  let reportStart!: () => void;
  const started = new Promise<void>(resolve => { reportStart = resolve; });
  let figureSignal: AbortSignal | undefined;
  const build = createTeacherDocx({ questions: [question], signal: abort.signal }, async (_figure: unknown, signal?: AbortSignal) => {
    assert.ok(signal);
    figureSignal = signal;
    reportStart();
    await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }));
    throw new Error('cancelled figure');
  });
  await started;
  abort.abort(new Error('WORD_TIMEOUT'));
  await assert.rejects(build, /WORD_TIMEOUT/);
  assert.equal(figureSignal?.aborted, true);
});

test('current student sheets use Word math, text and tables, with media only for diagrams', async () => {
  const questions = [
    bank.sheets.f83235f7496948fdb9c010dcffd2df7c.questions[2],
    bank.sheets['88be7002006f45e885e400988b092e7b'].questions[2],
    bank.sheets.b0a9541df5394b109da6b0129ad1a1f5.questions[3],
    bank.sheets['6f8b8cb06307457d8441232220d39e82'].questions[8],
  ];
  const urls: string[] = [];
  const image = async ({ url }: { url: string }) => {
    urls.push(url);
    return { bytes: new Uint8Array([1]), width: 240, height: 120 };
  };
  const files = unzipStored(await createTeacherDocx({ questions }, image));
  const xml = files['word/document.xml'];
  for (const tag of ['<m:oMath>', '<m:rad>', '<m:sSup>', '<m:f>', '<w:tbl>', '<w:bidiVisual w:val="1"/>']) {
    assert.ok(xml.includes(tag), tag);
  }
  assert.match(xml, /בתצוגת המכ״ם/);
  assert.match(xml, /תשובות סופיות/);
  assert.ok(!files['word/settings.xml'].includes('documentProtection'));
  assert.equal(urls.length, 6);
  assert.equal(urls.filter(url => url.endsWith('.svg')).length, 4);
  assert.equal(urls.filter(url => url.endsWith('.jpg')).length, 1);
  assert.equal(urls.filter(url => url.endsWith('.png')).length, 1);
  assert.equal((xml.match(/<w:drawing>/g) || []).length, 6);
  assert.match(mathXml('AB\\npara CD'), /∦/);
  const student = unzipStored(await createTeacherDocx({ questions: [questions[0]], includeAnswers: false }, image));
  assert.doesNotMatch(student['word/document.xml'], /תשובות סופיות|w:drawing/);
  assert.ok(!Object.keys(student).some(name => name.startsWith('word/media/')));
  assert.match(student['word/document.xml'], /<m:rad>/);
});

test('a junior reference uses the cited fact alone or the new number of a selected question', async () => {
  const source = bank.sheets['75d689c5b5a349e694c2e4f63978daac'].questions;
  const image = async () => ({ bytes: new Uint8Array([1]), width: 240, height: 120 });
  const alone = unzipStored(await createTeacherDocx({ questions: [source[4]], includeAnswers: false }, image));
  assert.match(visibleText(alone['word/document.xml']), /משאלה 3 בדף המקור/);
  assert.match(visibleText(alone['word/document.xml']), /נחצה בנקודה זו/);
  assert.doesNotMatch(visibleText(alone['word/document.xml']), /שאלה 2|תשובות סופיות/);
  const both = unzipStored(await createTeacherDocx({ questions: [source[3], source[4]] }, image));
  assert.doesNotMatch(visibleText(both['word/document.xml']), /בדף המקור/);
  assert.match(visibleText(both['word/document.xml']), /המסקנה של שאלה 1/);
});

test('a citation found only in an answer cannot point to an unrelated question in the new worksheet', async () => {
  const q = bank.sheets.b1e2fc9246c24ab5a2893fb47edab594.questions[3];
  const image = async () => ({ bytes: new Uint8Array([1]), width: 240, height: 120 });
  const xml = unzipStored(await createTeacherDocx({ questions: [q, fixture()] }, image))['word/document.xml'];
  const [body, answers] = visibleText(xml).split('תשובות סופיות');
  assert.doesNotMatch(body, /בדף המקור/);
  assert.match(answers, /שאלה 2 בדף המקור/);
});
