import { fetchVerifiedRows, parsePartialHintIndex, sha256Hex, validPdfId, type PartialHintIndex, type PartialPin, type VerifiedHints } from '../lib/partialWorksheetHints';
import { fetchSectionIndex, type SectionIndex, type SectionItem, type SectionQuestion } from '../lib/partialRamziSource';
import { askPartialRamzi } from '../lib/partialRamziTutor';
import { openSectionChat, type AskSection } from './partialWorksheetSectionChat';
import partialRegistry from '../data/partial-worksheet-hints.v1.json';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

interface SelectableSection {
  exerciseId: string;
  q: number;
  part: string;
  pin: PartialPin['pin'];
  listOnly?: boolean;
  hints?: VerifiedHints;
  source?: {question:SectionQuestion; item:SectionItem};
}

export function availableSections(hintIndex: PartialHintIndex | null, verified: ReadonlyMap<string,VerifiedHints>, source: SectionIndex | null): SelectableSection[] {
  const sections = new Map<string,SelectableSection>();
  for (const question of source?.questions ?? []) {
    for (const item of question.items) {
      // Unmeasured parts get a labelled page control; their positions are never guessed.
      const firstCrop = (item.crops ?? question.crops)[0];
      sections.set(item.id,{exerciseId:item.id,q:question.q,part:item.part,pin:item.pin ?? firstCrop,
        listOnly:!item.pin,source:{question,item}});
    }
  }
  for (const pin of hintIndex?.items ?? []) {
    const hints = verified.get(pin.exerciseId);
    const section = sections.get(pin.exerciseId);
    if (section) {
      section.pin = pin.pin;
      section.listOnly = false;
      section.hints = hints;
    } else if (hints) {
      sections.set(pin.exerciseId,{exerciseId:pin.exerciseId,q:pin.q,part:pin.part,pin:pin.pin,hints});
    }
  }
  return [...sections.values()];
}

interface ReaderWindow extends Window {
  NOAM_LEARNING_CONFIG?: unknown;
  pdfjsLib?: {
    GlobalWorkerOptions: {workerSrc: string};
    getDocument: (options: {data: Uint8Array; isEvalSupported: false; enableXfa: false}) => {promise: Promise<PDFDocumentProxy>};
  };
}

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error('Missing reader control');
  return found as T;
}

function label(item: SelectableSection): string {
  return 'שאלה '+item.q+(item.part ? ' · סעיף '+item.part+'׳' : '');
}

/** Display verified single-letter math in RTL prose. Other text remains literal. */
export function appendHintText(target: HTMLElement, text: string): void {
  let offset = 0;
  for (const match of text.matchAll(/\$([A-Za-z])\$/g)) {
    const start = match.index!;
    const end = start + match[0].length;
    if (text[start-1] === '$' || text[start-1] === '\\' || text[end] === '$') continue;
    target.append(text.slice(offset,start));
    const variable = target.ownerDocument.createElement('bdi');
    variable.dir = 'ltr';
    variable.textContent = match[1];
    target.append(variable);
    offset = end;
  }
  target.append(text.slice(offset));
}

function showHintPanel(item: SelectableSection, pin: HTMLButtonElement, ask: AskSection | null): () => void {
  const texts = item.hints ?? [];
  const chat = element('section-chat');
  const panel = element('hints');
  const list = element<HTMLOListElement>('hint-list');
  const feedback = element('feedback');
  const last = element('last-hint');
  feedback.hidden = texts.length === 0;
  last.hidden = true;
  document.querySelectorAll('.hint-pin[aria-pressed="true"]').forEach(button => button.setAttribute('aria-pressed','false'));
  pin.setAttribute('aria-pressed','true');
  element('hint-title').textContent = 'רמזי · '+label(item);
  list.replaceChildren();
  let shown = 0;
  function reveal() {
    if (shown >= texts.length) return;
    const li = document.createElement('li');
    appendHintText(li,texts[shown++]);
    list.append(li);
  }
  panel.hidden = false;
  function nextHint() {
    if (shown < texts.length) reveal();
    else { feedback.hidden = true; last.hidden = false; }
  }
  element('not-understood').onclick = nextHint;
  const resetChat = ask ? openSectionChat(chat, ask, feedback, () => {
    feedback.hidden = false;
    last.hidden = true;
    element('not-understood').onclick = () => {
      if (shown < texts.length) nextHint();
      else element('chat-question').focus();
    };
  }) : () => {};
  chat.hidden = !ask;
  function dismiss() {
    resetChat();
    panel.hidden = true;
    list.replaceChildren();
    pin.setAttribute('aria-pressed','false');
    const current = document.querySelector<HTMLButtonElement>('.hint-pin[data-exercise-id="'+item.exerciseId+'"]');
    current?.setAttribute('aria-pressed','false');
  }
  function close() {
    dismiss();
    document.querySelector<HTMLButtonElement>('.hint-pin[aria-pressed="false"][data-exercise-id="'+item.exerciseId+'"]')?.focus();
  }
  element('understood').onclick = close;
  element('close-hints').onclick = close;
  reveal();
  panel.focus({preventScroll:true});
  panel.scrollIntoView({block:'nearest'});
  return dismiss;
}

function displayPins(sections: SelectableSection[], page: number, open: (item: SelectableSection, pin: HTMLButtonElement) => void): void {
  const layer = element('pins');
  const list = element('pin-list');
  layer.replaceChildren();
  list.replaceChildren();
  list.hidden = true;
  const candidates = sections.filter(item => item.pin.page === page)
    .sort((a,b) => a.pin.y-b.pin.y);
  if (!candidates.length) return;
  const height = element('page').getBoundingClientRect().height;
  const width = element('page').getBoundingClientRect().width;
  const natural = candidates.map(item => item.pin.y*height);
  const spaced: number[] = [];
  for (let i=0;i<natural.length;i++) spaced.push(Math.max(natural[i],i ? spaced[i-1]+44 : 22));
  for (let i=spaced.length-1;i>=0;i--) spaced[i]=Math.min(spaced[i],i===spaced.length-1 ? height-22 : spaced[i+1]-44);
  // Extremely dense pages retain a separate full-size control for every reviewed item.
  const crowded = candidates.some(item => item.listOnly) || spaced.some((center,i) => Math.abs(center-natural[i])>15);
  list.hidden = !crowded;
  for (const [n,item] of candidates.entries()) {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'hint-pin';
    pin.dataset.exerciseId = item.exerciseId;
    pin.title = 'פתיחת רמזי · '+label(item);
    pin.setAttribute('aria-label',pin.title);
    pin.setAttribute('aria-pressed','false');
    pin.setAttribute('aria-controls','hints');
    if (crowded) {
      pin.textContent = 'רמזי · '+label(item);
      list.append(pin);
    } else {
      const mark = document.createElement('span');
      mark.className = 'pin-mark';
      mark.textContent = 'רמזי';
      pin.append(mark);
      // Keep the visible mark in the outer margin so the printed Hebrew part stays visible.
      pin.style.left = Math.min(Math.max(0,(item.pin.x+.038)*width),width-44)+'px';
      pin.style.top = spaced[n]+'px';
      layer.append(pin);
    }
    pin.onclick = () => open(item,pin);
  }
}

async function renderPage(page: PDFPageProxy, width: number): Promise<HTMLCanvasElement> {
  const visible = page.getViewport({scale:1});
  // The same canvas remains legible when the reader zooms to 160% on a phone.
  const resolution = Math.min(2250, Math.max(1400,width*1.6*Math.min(window.devicePixelRatio || 1,2)));
  const viewport = page.getViewport({scale:resolution/visible.width});
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  await page.render({canvasContext:context,viewport}).promise;
  return canvas;
}

export async function openPartialReader(): Promise<void> {
  const controls = element('reader');
  const status = element('status');
  const link = element<HTMLAnchorElement>('pdf-link');
  const pdfId = new URL(window.location.href).searchParams.getAll('pdf');
  if (pdfId.length !== 1 || !validPdfId(pdfId[0])) {
    status.textContent='קישור דף העבודה אינו תקין.';
    return;
  }

  try {
    const id = pdfId[0];
    const hintIndexPromise = Object.hasOwn(partialRegistry,id)
      ? fetch('/noam-ai/partial-hints/'+id+'.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)})
          .then(async r => r.ok ? parsePartialHintIndex(await r.json(),id) : null).catch(() => null)
      : Promise.resolve(null);
    const [hintIndex,source] = await Promise.all([hintIndexPromise,fetchSectionIndex(id).catch(() => null)]);
    const index = source ?? hintIndex;
    if (!index) throw new Error('Unregistered worksheet');
    // Keep independently verified hints usable when the optional chat source cannot load.
    const matchingHints = hintIndex?.editionId === index.editionId && hintIndex.pdfSha256 === index.pdfSha256 ? hintIndex : null;
    element('sheet-title').textContent = index.title;
    const pdfUrl = 'https://static.wixstatic.com/ugd/d8e7ad_'+id+'.pdf';
    const readerWindow = window as ReaderWindow;
    const verifiedPromise = matchingHints
      ? fetchVerifiedRows(matchingHints,readerWindow.NOAM_LEARNING_CONFIG).catch(() => new Map<string, VerifiedHints>())
      : Promise.resolve(new Map<string, VerifiedHints>());
    const bytesResponse = await fetch(pdfUrl,{credentials:'omit',signal:AbortSignal.timeout(20000)});
    if (!bytesResponse.ok) throw new Error('PDF unavailable');
    const bytes = await bytesResponse.arrayBuffer();
    if (await sha256Hex(bytes) !== index.pdfSha256) throw new Error('PDF identity mismatch');
    link.href = pdfUrl;
    link.hidden = false;
    const engine = readerWindow.pdfjsLib;
    if (!engine) throw new Error('PDF reader unavailable');
    engine.GlobalWorkerOptions.workerSrc = element('partial-viewer').dataset.worker!;
    const pdf = await engine.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,enableXfa:false}).promise;

    let page = 1;
    let rendered = 0;
    let sequence = 0;
    status.textContent = 'טוען את הרמזים הזמינים…';
    const verified = await verifiedPromise;
    const sections = availableSections(matchingHints,verified,source);
    if (sections.some(item => item.pin.page > pdf.numPages)) throw new Error('Pin outside PDF');
    const reviewedPages = [...new Set(sections.map(item => item.pin.page))].sort((a,b) => a-b);
    let dismissPanel: (() => void) | undefined;

    function selectSection(section: SelectableSection, pin: HTMLButtonElement) {
      dismissPanel?.();
      const selected = section.source;
      const ask: AskSection | null = source && selected ? (message,history,signal,challengeHost) =>
        askPartialRamzi({index:source, item:{...selected.item,q:selected.question.q}, message,history,signal,challengeHost}) : null;
      dismissPanel = showHintPanel(section,pin,ask);
    }
    const pageSelect = element<HTMLSelectElement>('reviewed-page');
    for (const n of reviewedPages) pageSelect.add(new Option('עמוד '+n,String(n)));
    element('reviewed-pages').hidden = reviewedPages.length === 0;
    const previous = element<HTMLButtonElement>('prev');
    const next = element<HTMLButtonElement>('next');
    const scroll = element('paper-scroll');
    const paper = element('paper');
    const zoom = element<HTMLButtonElement>('zoom');

    async function navigate(to: number) {
      if (to < 1 || to > pdf.numPages) return;
      page = to;
      const generation = ++sequence;
      rendered = 0;
      dismissPanel?.();
      dismissPanel = undefined;
      element('pins').replaceChildren();
      element('pin-list').replaceChildren();
      element('pin-list').hidden = true;
      paper.style.visibility = 'hidden';
      scroll.setAttribute('aria-busy','true');
      pageSelect.value = reviewedPages.includes(to) ? String(to) : '';
      previous.disabled = to===1;
      next.disabled = to===pdf.numPages;
      element('page-number').textContent='עמוד '+to+' מתוך '+pdf.numPages;
      try {
        const pageData = await pdf.getPage(to);
        const canvas = await renderPage(pageData, scroll.clientWidth);
        if (generation !== sequence) return;
        canvas.id = 'page';
        canvas.setAttribute('aria-label', 'עמוד '+to+' מתוך '+pdf.numPages);
        element('page').replaceWith(canvas);
        paper.style.visibility = '';
        scroll.setAttribute('aria-busy','false');
        rendered = to;
        refreshPins();
      } catch {
        if (generation !== sequence) return;
        scroll.setAttribute('aria-busy','false');
        status.textContent = 'העמוד לא נטען. אפשר לפתוח את קובץ ה־PDF בראש הדף.';
      }
    }

    function refreshPins() {
      if (!rendered) return;
      displayPins(sections,rendered,selectSection);
      status.textContent = sections.some(item => item.pin.page === rendered)
        ? 'לחצו על רמזי ליד הסעיף לעזרה.'
        : 'בעמוד הזה אין סעיפים עם רמזי.';
    }
    new ResizeObserver(() => {
      if (rendered) {
        const active = document.querySelector<HTMLElement>('.hint-pin[aria-pressed="true"]')?.dataset.exerciseId;
        refreshPins();
        if (active) document.querySelector<HTMLElement>('.hint-pin[data-exercise-id="'+active+'"]')?.setAttribute('aria-pressed','true');
      }
    }).observe(paper);
    pageSelect.onchange = () => {
      const selected = Number(pageSelect.value);
      if (reviewedPages.includes(selected)) void navigate(selected);
    };
    previous.onclick = () => { void navigate(page-1); };
    next.onclick = () => { void navigate(page+1); };
    zoom.onclick = () => {
      const enlarged = paper.classList.toggle('enlarged');
      zoom.setAttribute('aria-pressed',String(enlarged));
      zoom.textContent = enlarged ? 'חזרה לגודל רגיל' : 'הגדלה';
      if (enlarged) scroll.scrollLeft = scroll.scrollWidth-scroll.clientWidth;
    };
    controls.hidden = false;
    await navigate(reviewedPages[0] ?? 1);
  } catch {
    controls.hidden = true;
    status.textContent = link.hidden
      ? 'לא הצלחנו לאמת ולטעון את דף העבודה. אפשר לרענן ולנסות שוב.'
      : 'לא הצלחנו להציג את דף העבודה. אפשר לפתוח את קובץ ה־PDF בראש הדף.';
  }
}
