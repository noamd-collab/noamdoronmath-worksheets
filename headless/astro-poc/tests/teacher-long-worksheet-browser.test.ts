// Run from headless/astro-poc: node --import tsx --test tests/teacher-long-worksheet-browser.test.ts
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import puppeteer from 'puppeteer-core';
import { DOMParser } from 'linkedom';
import { longWorksheet } from './fixtures/teacherLongWorksheet';
import { resolveTestBrowser } from './helpers/chromium';
import { unzipStored } from './helpers/teacherWordZip';

const require = createRequire(import.meta.url);
const publicDir = new URL('../public/', import.meta.url);

async function openWizardFixture(t: TestContext, pdfReady = Promise.resolve()) {
  const { groups, catalog, pdfs, figures, markerColors } = longWorksheet();
  const wizard = await readFile(new URL('../src/teacher-pages/wizard.html', import.meta.url), 'utf8');
  // Serve the production wizard and modules, supplying installed PDF.js and its worker
  // locally. Other site-wide widgets do not participate in this teacher flow.
  const html = wizard.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g, (tag, src: string) => {
    if (src.includes('teacher-factoring-print.js')) return tag;
    if (src.endsWith('/pdf.min.js')) return '<script src="/fixture/pdf.min.js"></script>' +
      '<script>pdfjsLib.GlobalWorkerOptions.workerPort = new Worker("/fixture/pdf.worker.min.js");</script>';
    return '';
  });
  const selected: string[] = [];
  const wordSelections: unknown[] = [];
  let active = 0, peak = 0, requested = 0;
  let resume!: () => void;
  const figuresReady = new Promise<void>(resolve => { resume = resolve; });
  let firstPair!: () => void;
  const figuresStarted = new Promise<void>(resolve => { firstPair = resolve; });
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, 'http://localhost'), path = url.pathname;
    const json = (value: unknown) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(value));
    try {
      if (path === '/teachers/app') return res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }).end(html);
      if (path === '/fixture/pdf.min.js' || path === '/fixture/pdf.worker.min.js') {
        return res.writeHead(200, { 'content-type': 'text/javascript' }).end(await readFile(require.resolve('pdfjs-dist/build/' + path.split('/').pop())));
      }
      if (/^\/teachers\/[\w-]+\.js$/.test(path)) {
        return res.writeHead(200, { 'content-type': 'text/javascript' }).end(await readFile(new URL(path.slice(1), publicDir)));
      }
      if (path === '/teachers/teacher-catalog.json') return json(catalog);
      if (path.startsWith('/teachers/sheets/')) return json(groups.find(g => path.includes(g.sheet.pdfId))?.sheet);
      if (path === '/api/teacherQuestionManifest') return json(groups.find(g => g.sheet.pdfId === url.searchParams.get('pdfId'))?.manifest);
      if (pdfs.has(path)) {
        await pdfReady;
        return res.writeHead(200, { 'content-type': 'application/pdf' }).end(pdfs.get(path));
      }
      if (/^\/noam-ai\/section-figures\/[a-f0-9]{64}\.jpg$/.test(path)) {
        return res.writeHead(200, { 'content-type': 'image/jpeg' }).end(await readFile(new URL(path.slice(1), publicDir)));
      }
      if (figures.has(path)) {
        active++; requested++; peak = Math.max(peak, active);
        if (active >= 2) firstPair();
        await figuresReady;
        active--;
        return res.writeHead(200, { 'content-type': 'image/svg+xml' }).end(figures.get(path));
      }
      if (path === '/api/teacherWordQuestions' && req.method === 'POST') {
        let body = '';
        for await (const part of req) body += part;
        const { selection } = JSON.parse(body) as { selection: { pdfId: string; q: number }[] };
        wordSelections.push(selection);
        return json({ questions: selection.map(({ pdfId, q }) => {
          const question = groups.find(g => g.sheet.pdfId === pdfId)!.words[q - 1];
          selected.push(question.id);
          return question;
        }) });
      }
      res.writeHead(404).end();
    } catch (error) {
      res.destroy(error as Error);
    }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { resume(); server.closeAllConnections(); server.close(); });
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const origin = 'http://127.0.0.1:' + address.port;
  const directory = await mkdtemp(join(tmpdir(), 'teacher-long-worksheet-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const browser = await puppeteer.launch({ executablePath: resolveTestBrowser(), headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors: string[] = [], workers: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('workercreated', worker => workers.push(worker.url()));
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.url().startsWith(origin + '/') || /^(blob:|data:)/.test(req.url())) void req.continue();
    else void req.abort();
  });
  await page.evaluateOnNewDocument(() => {
    window.print = () => { document.body.dataset.printed = 'yes'; };
    document.addEventListener('click', event => {
      if (!event.isTrusted && event.target instanceof HTMLAnchorElement && event.target.download) {
        event.preventDefault();
        document.body.dataset.automaticBlocked = 'yes';
      }
    });
  });
  return { groups, catalog, markerColors, page, browser, errors, workers, directory, selected, wordSelections, figuresStarted, resume,
    get peak() { return peak; }, get requested() { return requested; },
    open: () => page.goto(origin + '/teachers/app?grade=9&topic=2&level=a') };
}

test('junior Word download uses the selected PDF identity and emits editable text and Office Math, with optional answers', async t => {
  const { page, groups, catalog, open, wordSelections, errors } = await openWizardFixture(t);
  const { topicId, sheet, manifest, words } = groups[0];
  const editionLabel = 'דפים חדשים';
  const binding = { juniorEdition: true, editionId: 'current', editionLabel: editionLabel + ' · PDF', expectedSha256: sheet.sourceSha256 };
  Object.assign(catalog.grades[0].topics[0].sheets[0], binding);
  Object.assign(sheet, binding, { topicId, wholeQuestionGeometry: true, exercisePageCount: 5, answerStartPage: 6 });
  sheet.questions.forEach((q, i) => Object.assign(q, { rows: manifest.exercises[i].crops }));
  Object.assign(sheet.answerMap.questions[0], { parts: ['א', 'ב', 'ג'] });
  Object.assign(words[0], {
    text: 'חשבו את ערכי הביטויים', figure: undefined, editionLabel,
    items: [
      { label: 'א', text: '$2 + 3$', answer: '$5$' },
      { label: 'ב', text: '$4^2$', answer: '$16$' },
      { label: 'ג', text: '$\\f{8}{2}$', answer: '$4$' },
    ],
  });
  await page.setViewport({ width: 390, height: 844 });
  await open();
  await page.waitForSelector('input[data-whole-question]');
  await page.click('input[data-whole-question]');
  assert.match(await page.$eval('#wizard-selection-summary', el => el.textContent), /שאלה אחת · 3 סעיפים/);
  await page.click('#wizard-next');
  const download = '#wizard-result [data-word-download]';
  const save = '#wizard-result [data-word-status] a[download]';
  for (const answers of [true, false]) {
    if (!answers) await page.click('#print-include-answers');
    await page.waitForFunction(() => !document.querySelector<HTMLButtonElement>('#wizard-print')?.disabled);
    assert.match(await page.$eval('#wizard-review-content', el => el.textContent), /3 סעיפים/);
    assert.match(await page.$eval(download, el => el.textContent), /ל־Word לעריכה/);
    await page.click(download);
    await page.waitForSelector(save, { visible: true });
    const result = await page.$eval(save, async el => {
      const blob = await (await fetch((el as HTMLAnchorElement).href)).blob();
      const docx = await new Promise<string>(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.readAsDataURL(blob);
      });
      return { docx, printPages: document.querySelectorAll('#print-area .crop-sheet canvas').length };
    });
    const bytes = Buffer.from(result.docx, 'base64');
    const parts = unzipStored(bytes);
    assert.equal(result.printPages, answers ? 2 : 1);
    assert.equal(Object.keys(parts).filter(key => key.startsWith('word/media/')).length, 0);
    const xml = parts['word/document.xml'];
    assert.ok(xml.includes(words[0].text) && xml.includes(editionLabel));
    assert.ok(!xml.includes(binding.editionLabel), 'keep the bank’s shorter edition label');
    assert.ok(!xml.includes(words[1].text));
    assert.equal((xml.match(/<m:oMath>/g) || []).length, answers ? 6 : 3);
    assert.ok(xml.includes('<m:f>') && xml.includes('<m:sSup>'));
    assert.equal(xml.includes('תשובות סופיות'), answers);
    assert.equal(xml.includes('<w:pageBreakBefore/>'), answers);
    assert.deepEqual(wordSelections.shift(), [{ pdfId: sheet.pdfId, q: 1, sourceSha256: sheet.sourceSha256 }]);
    assert.equal(wordSelections.length, 0);
    assert.deepEqual(errors, []);
  }
});

for (const [width, height, keepPosition] of [
  [1454, 920, true], [1454, 920], [1280, 650], [390, 844], [320, 568], [844, 390], [667, 375],
] as const) {
  test(`first Word mouse click survives print preview completion at ${width}px${keepPosition ? ' with natural scroll' : ''}`, async t => {
    let releasePdf!: () => void;
    const pdfReady = new Promise<void>(resolve => { releasePdf = resolve; });
    t.after(releasePdf);
    const { page, open, wordSelections, groups, resume } = await openWizardFixture(t, pdfReady);
    resume();
    await page.setViewport({ width, height });
    await open();
    await page.waitForSelector('input[data-whole-question]');
    // Include the private workspace strip and the signed-in account row.
    await page.evaluate(() => {
      const strip = document.createElement('div');
      strip.style.height = '60px';
      document.body.prepend(strip);
      document.querySelector('[data-site-account]')!.innerHTML = '<button style="min-height:44px">מחובר</button>';
    });
    await page.$eval('input[data-whole-question]', input => (input as HTMLInputElement).click());
    await page.click('#wizard-next');
    await page.waitForSelector('#wizard-review', { visible: true });
    const selector = '#wizard-result [data-word-download]';
    // A locator click would scroll the target into view and hide the Safari failure.
    const target = async (query: string) => {
      const bounds = await page.$eval(query, button => {
        const { left, top, right, bottom, width, height } = button.getBoundingClientRect();
        const x = left + width / 2, y = top + height / 2;
        const exposed = [top + 3, y, bottom - 3].every(py =>
          button.contains(document.elementFromPoint(x, py)));
        return { x, y, left, right, top, bottom, exposed };
      });
      assert.ok(bounds.exposed && bounds.left >= 0 && bounds.right <= width &&
        bounds.top >= 0 && bounds.bottom <= height, query + ' ' + JSON.stringify(bounds));
      return bounds;
    };
    await target(selector);
    // Resetting to zero suppresses browser scroll anchoring. Exercise the natural
    // position as well as Safari's top-of-page position while the preview grows.
    if (!keepPosition) {
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        document.querySelector('.app')!.scrollTop = 0;
      });
    }
    await target('#print-include-answers');
    const point = await target(selector);
    const overButton = () => page.evaluate(({ x, y }, selector) =>
      Boolean(document.elementFromPoint(x, y)?.closest(selector)), point, selector);
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    releasePdf();
    await page.waitForSelector('#wizard-preview .crop-sheet', { visible: true });
    const stillOverButton = await overButton();
    await page.mouse.up();
    assert.ok(stillOverButton, 'preview must not displace the mouse target');
    await page.waitForSelector('#wizard-result [data-word-status] a[download]', { visible: true });
    const { pdfId, sourceSha256 } = groups[0].sheet;
    const request = [{ pdfId, sourceSha256, q: 1 }];
    assert.deepEqual(wordSelections, [request]);
    const toggle = await target('#print-include-answers');
    await page.mouse.click(toggle.x, toggle.y);
    await page.waitForSelector('#print-include-answers:not(:checked)');
    const student = await target(selector);
    await page.mouse.click(student.x, student.y);
    await page.waitForFunction(() =>
      document.querySelector('#wizard-result [data-word-status]')?.textContent?.includes('הקובץ לתלמיד'));
    assert.deepEqual(wordSelections, [request, request]);
  });
}

test('the teacher can print and save 100 questions across two topics with 40 figures', { timeout: 90_000 }, async t => {
  const fixture = await openWizardFixture(t);
  const { groups, markerColors, page, browser, errors, workers, directory, selected, figuresStarted, resume } = fixture;
  await fixture.open();
  for (const [index, { sheet }] of groups.entries()) {
    if (index) {
      await page.click('#add-topic');
      await page.select('#topic', String(groups[index].topicId));
    }
    await page.waitForFunction(id => document.querySelector<HTMLInputElement>('input[data-whole-question]')?.dataset.wholeQuestion?.includes(id), {}, sheet.pdfId);
    await page.evaluate(() => {
      // The list is re-rendered after each selection, so get a fresh input each time.
      const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-whole-question]'));
      for (const input of inputs) {
        const key = CSS.escape(input.dataset.wholeQuestion!);
        const current = document.querySelector<HTMLInputElement>(`[data-whole-question="${key}"]`)!;
        if (!current.checked) current.click();
      }
    });
  }
  for (let step = 0; step < 3 && !await page.$eval('#wizard-result', el => el.getBoundingClientRect().width > 0); step++) {
    await page.click('#wizard-next');
  }
  const printPages = '#print-area .crop-sheet img[data-print-page]';
  await page.waitForFunction(selector => {
    const images = Array.from(document.querySelectorAll<HTMLImageElement>(selector));
    return images.length > 1 && images.every(img => img.complete && img.naturalWidth >= 1000)
      && !document.querySelector<HTMLButtonElement>('#wizard-print')!.disabled;
  }, {}, printPages);
  const numberOfPages = await page.$$eval(printPages, images => images.length);
  const result = '#wizard-result [data-word-status] a[download]';
  await page.click('#wizard-result [data-word-download]');
  await figuresStarted;
  await page.click('#wizard-print');
  resume();
  await page.waitForSelector(result, { visible: true });
  await page.waitForSelector('body[data-printed="yes"][data-automatic-blocked="yes"]');
  assert.equal(fixture.requested, 40);
  assert.ok(fixture.peak >= 2 && fixture.peak <= 4, 'bounded parallel figure requests');
  assert.deepEqual(selected, groups.flatMap(g => g.words.map(q => q.id)));
  assert.ok(workers.some(url => url.includes('teacher-word-export.js')), 'Word is built by its worker');

  const session = await browser.target().createCDPSession();
  await session.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: directory, eventsEnabled: true });
  const downloaded = new Promise<void>((resolve, reject) => {
    session.on('Browser.downloadProgress', ({ state }) => {
      if (state === 'completed') resolve();
      if (state === 'canceled') reject(Error('manual Word download canceled'));
    });
  });
  const filename = await page.$eval(result, a => (a as HTMLAnchorElement).download);
  await Promise.all([downloaded, page.click(result)]);
  const parts = unzipStored(await readFile(join(directory, filename)));
  const xml = parts['word/document.xml'];
  assert.equal(Object.keys(parts).filter(k => k.startsWith('word/media/')).length, 40);
  // The numeric suffixes of the fixture IDs also live in Office Math.
  // Verify the visible text in order across both Word text and math runs.
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const paragraphs = [...doc.getElementsByTagName('w:p')];
  const words = groups.flatMap(group => group.words);
  for (const [prefix, expected] of [
    ['שאלה ', words.map(q => q.text)],
    ['א. תשובה ', words.map(q => 'א. ' + q.items[0].answer)],
  ] as const) {
    const markers = paragraphs.filter(p => p.textContent?.startsWith(prefix) && !p.getElementsByTagName('w:pStyle').length);
    assert.deepEqual(markers.map(p => p.textContent), expected);
    assert.deepEqual(markers.map(p => p.getElementsByTagName('m:oMath')[0]?.textContent),
      expected.map(text => text.slice(-3)));
  }
  const equations = [...doc.getElementsByTagName('m:oMath')];
  assert.equal(equations.length, 300);
  assert.equal(equations.filter(eq => eq.textContent === 'x+3=7').length, 100);

  const printed = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const output = await page.evaluate(async ({ base64, markers }) => {
    const lib = (window as Window & typeof globalThis & { pdfjsLib: typeof import('pdfjs-dist') }).pdfjsLib;
    const data = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    const pdf = await lib.getDocument({ data }).promise;
    const expected = new Set(markers), found = new Set<number>(), perPage = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const printedPage = await pdf.getPage(i), viewport = printedPage.getViewport({ scale: 1 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext('2d')!;
      await printedPage.render({ canvasContext: context, viewport }).promise;
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const colors = new Set<number>();
      for (let at = 0; at < pixels.length; at += 16) {
        const key = (pixels[at] << 16) | (pixels[at + 1] << 8) | pixels[at + 2];
        if (expected.has(key)) { colors.add(key); found.add(key); }
      }
      perPage.push({ width: canvas.width, height: canvas.height, crops: colors.size });
      printedPage.cleanup();
    }
    await pdf.destroy();
    return { perPage, found: Array.from(found) };
  }, { base64: Buffer.from(printed).toString('base64'), markers: markerColors });
  assert.equal(output.perPage.length, numberOfPages);
  for (const p of output.perPage) {
    assert.ok(Math.abs(p.width - 595) <= 1 && Math.abs(p.height - 842) <= 1, 'A4 output');
    assert.ok(p.crops > 0, 'each printed page contains source content');
  }
  assert.deepEqual(new Set(output.found), new Set(markerColors), 'all 100 exercises and 100 answers survived printing');
  assert.deepEqual(errors, []);
  t.diagnostic(`${numberOfPages} A4 pages retained ${output.found.length} source crops, DOCX retained 40 figures`);
});

test('a tall junior diagram loads in a background tab and is encoded as a proportional PNG', async t => {
  const { page, browser, open } = await openWizardFixture(t);
  await open();
  const other = await browser.newPage();
  await other.bringToFront();
  const result = await page.evaluate(async sha256 => {
    const moduleUrl = '/teachers/teacher-word-export.js';
    const { loadWordFigure } = await import(moduleUrl);
    const url = '/noam-ai/section-figures/' + sha256 + '.jpg';
    const { bytes, width, height } = await loadWordFigure({ url, sha256, displayWidthPx: 480 });
    const invalid = await loadWordFigure({ url, sha256: '0'.repeat(64) }).then(() => '', (e: Error) => e.message);
    return { signature: Array.from(bytes.slice(0, 8)), width, height, invalid };
  }, 'cdc8f6462874bb1304cccae0243aae4ceaec63132042d97c0518077832c53d52');
  assert.deepEqual(result.signature, [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(result.invalid, 'WORD_FIGURE_SOURCE');
  assert.ok(result.height < 700 && Math.abs(result.width / result.height - 353 / 829) < 0.001);
});
