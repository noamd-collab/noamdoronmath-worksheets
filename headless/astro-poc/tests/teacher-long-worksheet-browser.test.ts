// Run from headless/astro-poc: node --import tsx --test tests/teacher-long-worksheet-browser.test.ts
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import puppeteer from 'puppeteer-core';
import { longWorksheet } from './fixtures/teacherLongWorksheet';
import { resolveTestBrowser } from './helpers/chromium';
import { unzipStored } from './helpers/teacherWordZip';

interface BankDriveOutput {
  getFiles(): Promise<{ name: string; blob: Blob }[]>;
  getKey(): string;
}
type TestWindow = Window & typeof globalThis & {
  NoamDriveLibrary: { mount: (container: Element, options: BankDriveOutput) => { destroy(): void } };
  bankOutput: BankDriveOutput;
};

const require = createRequire(import.meta.url);
const publicDir = new URL('../public/', import.meta.url);

test('the teacher can print and save 100 questions across two topics with 40 figures', { timeout: 90_000 }, async t => {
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
  let pdfModuleRequests = 0;
  let noWord = false;
  const selected: string[] = [];
  let active = 0, peak = 0, requested = 0;
  let resume!: () => void;
  const figuresReady = new Promise<void>(resolve => { resume = resolve; });
  let firstPair!: () => void;
  const figuresStarted = new Promise<void>(resolve => { firstPair = resolve; });
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, 'http://localhost'), path = url.pathname;
    const json = (value: unknown) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(value));
    try {
      if (path === '/teachers/worksheet-drive-pdf.js') pdfModuleRequests++;
      if (path === '/api/teacherWordQuestions' && noWord) return res.writeHead(422, {'content-type':'application/json'}).end(JSON.stringify({error:'WORD_CONTENT_UNAVAILABLE'}));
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
      if (pdfs.has(path)) return res.writeHead(200, { 'content-type': 'application/pdf' }).end(pdfs.get(path));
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
    const state = window as TestWindow;
    state.NoamDriveLibrary = { mount(_container, options) {
      state.bankOutput = options;
      return { destroy() {} };
    } };
    window.print = () => { document.body.dataset.printed = 'yes'; };
    document.addEventListener('click', event => {
      if (!event.isTrusted && event.target instanceof HTMLAnchorElement && event.target.download) {
        event.preventDefault();
        document.body.dataset.automaticBlocked = 'yes';
      }
    });
  });
  await page.goto(origin + '/teachers/app?grade=9&topic=2&level=a');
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
  assert.equal(requested, 40);
  assert.ok(peak >= 2 && peak <= 4, 'bounded parallel figure requests');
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
  let lastQuestion = -1;
  for (const { words } of groups) for (const q of words) {
    const position = xml.indexOf(q.text);
    assert.ok(position > lastQuestion, 'ordered question ' + q.text);
    lastQuestion = position;
    assert.ok(xml.includes(q.items[0].answer), 'answer to ' + q.text);
  }
  assert.equal((xml.match(/<m:oMath>/g) || []).length, 100);

  const printed = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const inspectPdf = (base64: string) => page.evaluate(async ({ base64, markers }) => {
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
      perPage.push({ width: canvas.width, height: canvas.height, crops: colors.size, markers: Array.from(colors).sort((a, b) => a - b) });
      printedPage.cleanup();
    }
    await pdf.destroy();
    return { perPage, found: Array.from(found) };
  }, { base64, markers: markerColors });
  const output = await inspectPdf(Buffer.from(printed).toString('base64'));
  assert.equal(output.perPage.length, numberOfPages);
  for (const p of output.perPage) {
    assert.ok(Math.abs(p.width - 595) <= 1 && Math.abs(p.height - 842) <= 1, 'A4 output');
    assert.ok(p.crops > 0, 'each printed page contains source content');
  }
  assert.deepEqual(new Set(output.found), new Set(markerColors), 'all 100 exercises and 100 answers survived printing');
  assert.equal(pdfModuleRequests, 0, 'Drive PDF preparation is lazy');
  const uploads = await page.evaluate(async () => {
    const options = (window as TestWindow).bankOutput;
    const files = await options.getFiles();
    const data = [];
    for (const file of files) {
      data.push(await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file.blob);
      }));
    }
    return { key: options.getKey(), names: files.map(f => f.name), pdf: data[0], docx: data[1] };
  });
  assert.equal(pdfModuleRequests, 1);
  assert.match(uploads.names[0], /\.pdf$/u);
  assert.match(uploads.names[1], /\.docx$/u);
  assert.deepEqual(Buffer.from(uploads.docx, 'base64'), await readFile(join(directory, filename)));
  const saved = await inspectPdf(uploads.pdf);
  assert.equal(saved.perPage.length, numberOfPages);
  assert.ok(saved.perPage.every(p => Math.abs(p.width - 595) <= 1 && Math.abs(p.height - 842) <= 1 && p.crops > 0));
  assert.deepEqual(new Set(saved.found), new Set(markerColors));
  assert.deepEqual(saved.perPage.map(p => p.markers), output.perPage.map(p => p.markers), 'Drive keeps the printer’s exact question and answer page order');

  noWord = true;
  await page.evaluate(() => {
    const testWindow = window as TestWindow & { previousOutput?: BankDriveOutput };
    testWindow.previousOutput = testWindow.bankOutput;
    delete document.body.dataset.automaticBlocked;
    document.querySelector<HTMLInputElement>('#print-include-answers')!.click();
  });
  await page.waitForFunction(key => {
    const current = (window as TestWindow).bankOutput.getKey();
    return current && current !== key;
  }, {}, uploads.key);
  const updated = await page.evaluate(async () => {
    const state = window as TestWindow & { previousOutput: BankDriveOutput };
    const rejected = await state.previousOutput.getFiles().then(() => false, () => true);
    return { rejected, stale: state.previousOutput.getKey(), names: (await state.bankOutput.getFiles()).map(f => f.name),
      note: document.querySelector('#wizard-drive')?.textContent,
      automaticallyDownloaded: Boolean(document.body.dataset.automaticBlocked) };
  });
  assert.ok(updated.rejected);
  assert.equal(updated.stale, '');
  assert.equal(updated.names.length, 1);
  assert.match(updated.names[0], /\.pdf$/u);
  assert.match(updated.note || '', /PDF/);
  assert.equal(updated.automaticallyDownloaded, false);
  assert.deepEqual(errors, []);
  t.diagnostic(`${numberOfPages} A4 pages retained ${output.found.length} source crops, DOCX retained 40 figures`);
});
