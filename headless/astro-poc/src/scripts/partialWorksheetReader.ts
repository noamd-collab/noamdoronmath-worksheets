import { matchesHintSource } from '../lib/partialBaseHints';
import { retryHintGet } from '../lib/hintReadRecovery';
import { fetchVerifiedRows, fetchPartialHintIndex, sha256Hex, validPdfId, type PartialHintIndex, type PartialPin, type VerifiedHints } from '../lib/partialWorksheetHints';
import { fetchSectionIndex, type SectionIndex, type SectionItem, type SectionQuestion } from '../lib/partialRamziSource';
import { createRamziReaderSession, type HintOrdinal } from '../lib/partialRamziSession';
import { mountSectionGlossary } from './partialWorksheetGlossary';
import { askPartialRamzi } from '../lib/partialRamziTutor';
import { openSectionChat, type AskSection } from './partialWorksheetSectionChat';
import partialRegistry from '../data/partial-worksheet-hints.v1.json';
import sectionRegistry from '../data/ramzi-section-index.v1.json';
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

type ReaderSession = ReturnType<typeof createRamziReaderSession>;

function showHintPanel(item: SelectableSection, ask: AskSection | null, session: ReaderSession,
  grade: number, onClose: () => void, focus: boolean, unavailable: boolean): () => void {
  const hints = item.hints;
  const chat = element('section-chat');
  const panel = element('hints');
  const list = element<HTMLOListElement>('hint-list');
  const choices = element('hint-choices');
  const buttons = choices.querySelectorAll<HTMLButtonElement>('button[data-hint]');
  const feedback = element('feedback');
  const last = element('last-hint');
  const more = element<HTMLButtonElement>('not-understood');
  panel.hidden = false;
  list.replaceChildren();
  element('section-hint-recovery').hidden = !unavailable;
  choices.hidden = !hints;
  list.hidden = !hints;
  feedback.hidden = !hints;
  last.hidden = true;

  let ordinal: HintOrdinal = session.getHint(item.exerciseId) ?? 1;
  function showHint(next: HintOrdinal) {
    if (!hints) return;
    ordinal = next;
    const li = document.createElement('li');
    li.value = next;
    appendHintText(li,hints[next-1]);
    list.replaceChildren(li);
    for (const button of buttons) button.setAttribute('aria-pressed',String(Number(button.dataset.hint) === next));
    session.saveHint(item.exerciseId,next);
    feedback.hidden = false;
    last.hidden = true;
    more.onclick = advanceHint;
  }
  function advanceHint() {
    if (hints && ordinal < 3) showHint(ordinal === 1 ? 2 : 3);
    else {
      feedback.hidden = true;
      last.hidden = false;
      if (ask) element('chat-question').focus();
    }
  }
  for (const button of buttons) {
    const n = Number(button.dataset.hint);
    button.setAttribute('aria-pressed','false');
    button.onclick = (n === 1 || n === 2 || n === 3) ? () => showHint(n) : null;
  }
  showHint(ordinal);
  const resetChat = ask ? openSectionChat(chat,ask,feedback,() => {
    feedback.hidden = false;
    last.hidden = true;
    more.onclick = () => {
      if (hints && ordinal < 3) advanceHint();
      else element('chat-question').focus();
    };
  },session.chat(item.exerciseId)) : () => {};
  chat.hidden = !ask;
  const resetGlossary = mountSectionGlossary(element('section-glossary'),grade,[list,element('chat-exchange')]);
  element('understood').onclick = onClose;
  element('close-hints').onclick = onClose;
  if (focus) {
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'nearest'});
  }
  return () => {
    resetGlossary();
    resetChat();
    panel.hidden = true;
    list.replaceChildren();
    for (const button of buttons) button.onclick = null;
  };
}

function spacedPinCenters(natural: number[], height: number): number[] {
  const centers: number[] = [];
  for (let i=0;i<natural.length;i++) centers.push(Math.max(natural[i],i ? centers[i-1]+44 : 22));
  for (let i=centers.length-1;i>=0;i--) centers[i]=Math.min(centers[i],i===centers.length-1 ? height-22 : centers[i+1]-44);
  return centers;
}

function helpPin(className: string, name: string, controls: string): HTMLButtonElement {
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = className;
  pin.title = name;
  pin.setAttribute('aria-label',name);
  pin.setAttribute('aria-controls',controls);
  const mark = document.createElement('span');
  mark.className = 'pin-mark';
  mark.setAttribute('aria-hidden','true');
  mark.textContent = '?';
  pin.append(mark);
  return pin;
}

export function displayPins(sections: SelectableSection[], page: number,
  open: (item: SelectableSection, origin: HTMLButtonElement) => void): void {
  const layer = element('pins');
  const list = element('pin-list');
  layer.replaceChildren();
  list.replaceChildren();
  list.hidden = true;
  const candidates = sections.filter(item => item.pin.page === page).sort((a,b) => a.pin.y-b.pin.y);
  if (!candidates.length) return;
  const {height,width} = element('page').getBoundingClientRect();
  const natural = candidates.map(item => item.pin.y*height);
  const spaced = spacedPinCenters(natural,height);
  const crowded = candidates.some(item => item.listOnly) || spaced.some((center,i) => Math.abs(center-natural[i])>15);
  list.hidden = !crowded;

  function place(pin: HTMLButtonElement, item: SelectableSection, center: number) {
    // The mark stays in the outer margin beside the measured line of print.
    pin.style.left = Math.min(Math.max(0,(item.pin.x+.038)*width),width-44)+'px';
    pin.style.top = center+'px';
    layer.append(pin);
  }
  function partButton(item: SelectableSection) {
    const pin = helpPin('hint-pin','פתיחת רמזי · '+label(item),'hints');
    pin.dataset.exerciseId = item.exerciseId;
    pin.setAttribute('aria-pressed','false');
    pin.onclick = () => open(item,pin);
    return pin;
  }
  if (!crowded) {
    candidates.forEach((item,i) => place(partButton(item),item,spaced[i]));
    return;
  }

  // A dense question has one mark beside its first measured part. Its part
  // controls remain grouped in the list; an unmeasured crop is never a pin.
  const groups = new Map<number,SelectableSection[]>();
  for (const item of candidates) {
    if (!groups.has(item.q)) groups.set(item.q,[]);
    groups.get(item.q)!.push(item);
  }
  const anchors = candidates.filter(item => !item.listOnly && groups.get(item.q)!.find(part => !part.listOnly) === item);
  const centers = spacedPinCenters(anchors.map(item => item.pin.y*height),height);
  for (const [q,parts] of groups) {
    const anchorIndex = anchors.findIndex(item => item.q === q);
    const group = document.createElement('fieldset');
    group.className = 'pin-question-parts';
    group.id = 'pin-group-'+page+'-'+q;
    const name = 'בחירת סעיף בשאלה '+q;
    const legend = document.createElement('legend');
    legend.textContent = name;
    group.append(legend);
    for (const part of parts) {
      const button = partButton(part);
      button.append(label(part));
      group.append(button);
    }
    list.append(group);
    if (anchorIndex < 0) continue;
    const anchor = anchors[anchorIndex];
    const single = parts.length === 1;
    const mark = helpPin('question-pin',single ? 'פתיחת רמזי · '+label(anchor) : name,single ? 'hints' : group.id);
    mark.dataset.question = String(q);
    mark.onclick = single ? () => open(anchor,mark) : () => {
      group.querySelector('button')!.focus({preventScroll:true});
      group.scrollIntoView({block:'center',inline:'nearest'});
    };
    place(mark,anchor,centers[anchorIndex]);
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

// A manual retry reopens the same worksheet. The reader restores the chosen
// section from its session without submitting any chat draft or pending message.
function recoveryNotice() {
  const notice = element('hint-recovery');
  const message = element('hint-recovery-status');
  const section = element('section-hint-status');
  const retry = element<HTMLButtonElement>('retry-hints');
  const sectionRetry = element<HTMLButtonElement>('retry-section-hints');
  let complete = false;
  let retryAt = 0;
  const wait = () => {
    if (complete) return;
    notice.hidden = false;
    message.textContent = 'יש עומס כרגע. ננסה לטעון שוב באופן אוטומטי.';
  };
  const failed = (error: unknown) => {
    if (complete) return;
    const delay = (error as { retryAfterMs?: number } | null)?.retryAfterMs;
    if (delay && Number.isFinite(delay)) retryAt = Math.max(retryAt, Date.now()+delay);
  };
  const finish = (error?: string) => {
    complete = true;
    notice.hidden = !error;
    if (!error) return;
    retry.hidden = false;
    const ready = () => {
      const left = retryAt-Date.now();
      const delay = left > 0 ? ' אפשר לנסות שוב בעוד '+Math.ceil(left/1000)+' שניות.' : '';
      message.textContent = error+delay;
      section.textContent = 'הרמזים לסעיף הזה לא נטענו.'+delay;
      retry.disabled = sectionRetry.disabled = left > 0;
      if (left > 0) window.setTimeout(ready, Math.min(left,1000));
    };
    ready();
    retry.onclick = sectionRetry.onclick = () => {
      if (retry.disabled || Date.now() < retryAt) return;
      retry.disabled = sectionRetry.disabled = true;
      window.location.reload();
    };
  };
  return {wait,failed,finish};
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

  const notice = recoveryNotice();
  try {
    const id = pdfId[0];
    // The shipped registries bind the PDF independently of either network map.
    // A throttled map must not block opening or paging through a verified PDF.
    const hintBinding = partialRegistry[id as keyof typeof partialRegistry];
    const binding = sectionRegistry[id as keyof typeof sectionRegistry] ?? hintBinding;
    if (!binding || (hintBinding && hintBinding.pdfSha256 !== binding.pdfSha256)) {
      throw new Error('Unregistered worksheet or conflicting PDF identity');
    }
    const expectsHints = !!hintBinding;
    const readerWindow = window as ReaderWindow;
    const hintIndexPromise = fetchPartialHintIndex(id,notice.wait).catch(error => {
      notice.failed(error);
      return null;
    });
    const sourcePromise = fetchSectionIndex(id).catch(() => null);
    const verifiedPromise = hintIndexPromise.then(index => index
      ? fetchVerifiedRows(index,readerWindow.NOAM_LEARNING_CONFIG,notice.wait)
      : new Map<string, VerifiedHints>()).catch(error => {
      notice.failed(error);
      return new Map<string, VerifiedHints>();
    });
    const pdfUrl = 'https://static.wixstatic.com/ugd/d8e7ad_'+id+'.pdf';
    const bytesResponse = await retryHintGet(
      () => fetch(pdfUrl,{credentials:'omit',signal:AbortSignal.timeout(20000)}), notice.wait);
    if (!bytesResponse.ok) throw new Error('PDF unavailable');
    const bytes = await bytesResponse.arrayBuffer();
    if (await sha256Hex(bytes) !== binding.pdfSha256) throw new Error('PDF identity mismatch');
    link.href = pdfUrl;
    link.hidden = false;
    const engine = readerWindow.pdfjsLib;
    if (!engine) throw new Error('PDF reader unavailable');
    engine.GlobalWorkerOptions.workerSrc = element('partial-viewer').dataset.worker!;
    const pdf = await engine.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,enableXfa:false}).promise;

    const session = createRamziReaderSession({pdfId:id,pdfSha256:binding.pdfSha256,editionId:binding.editionId});
    const initial = session.getView();
    let pendingSelection = initial?.exerciseId ?? null;
    let page = 1;
    let rendered = 0;
    let sequence = 0;
    status.textContent = 'טוען את הרמזים הזמינים…';
    let loading = true;
    let sections: SelectableSection[] = [];
    const byId = new Map<string,SelectableSection>();
    let reviewedPages: number[] = [];
    const picker = element<HTMLSelectElement>('choose-section');
    const fallback = element<HTMLDetailsElement>('section-picker');
    let active: string | null = null;
    let dismissPanel: (() => void) | undefined;
    const returnToRamzi = element<HTMLButtonElement>('return-to-ramzi');
    returnToRamzi.onclick = () => {
      const panel = element('hints');
      panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'nearest'});
    };

    function updatePanelLocation() {
      const section = active ? byId.get(active) : undefined;
      const onAnotherPage = !!section && section.pin.page !== page;
      returnToRamzi.hidden = !onAnotherPage;
      if (!section) return;
      const name = label(section);
      element('hint-title').textContent = 'רמזי · '+name+(onAnotherPage ? ' · עמוד '+section.pin.page : '');
      if (onAnotherPage) returnToRamzi.textContent = 'לשיחה עם רמזי על '+name;
    }

    function markPins() {
      for (const pin of document.querySelectorAll<HTMLButtonElement>('.hint-pin')) {
        pin.setAttribute('aria-pressed',String(pin.dataset.exerciseId === active));
      }
    }
    function remember() {
      session.saveView({page,exerciseId:active ?? pendingSelection,zoomed:paper.classList.contains('enlarged')});
    }
    function dismiss() {
      dismissPanel?.();
      dismissPanel = undefined;
      active = null;
      pendingSelection = null;
      picker.value = '';
      updatePanelLocation();
      markPins();
    }
    function selectSection(section: SelectableSection, trigger: 'pin' | 'picker' | 'restore', pinOrigin?: HTMLButtonElement) {
      if (trigger !== 'restore' && active === section.exerciseId && dismissPanel) {
        const panel = element('hints');
        panel.focus({preventScroll:true});
        panel.scrollIntoView({block:'nearest'});
        return;
      }
      dismiss();
      active = section.exerciseId;
      picker.value = active;
      updatePanelLocation();
      markPins();
      remember();
      const selected = section.source;
      const grade = source?.grade ?? Number(/^G([789])-/.exec(section.exerciseId)?.[1]);
      // A missing prepared set must never turn this exercise into a chat-only exercise.
      const missing = expectsHints && !section.hints;
      const ask: AskSection | null = !missing && source && selected ? (message,history,signal,challengeHost) =>
        askPartialRamzi({index:source, item:{...selected.item,q:selected.question.q}, message,history,signal,challengeHost}) : null;
      dismissPanel = showHintPanel(section,ask,session,grade,() => {
        dismiss();
        remember();
        const fallbackControl = fallback.open ? picker : element('section-picker-toggle');
        const opener = trigger === 'picker' ? fallbackControl : pinOrigin?.isConnected ? pinOrigin :
          document.querySelector<HTMLButtonElement>('.hint-pin[data-exercise-id="'+section.exerciseId+'"]');
        (opener ?? fallbackControl).focus();
      },trigger !== 'restore',missing);
    }
    const pageSelect = element<HTMLSelectElement>('reviewed-page');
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
      // Browsing the PDF leaves the chosen exercise and any pending answer mounted.
      updatePanelLocation();
      remember();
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
        showPageFailure();
      }
    }

    function showPageFailure() {
      fallback.open = sections.length > 0;
      status.textContent = sections.length
        ? 'העמוד לא נטען. אפשר לבחור סעיף ברשימה כדי לקבל עזרה מרמזי, או לפתוח את ה־PDF.'
        : 'העמוד לא נטען. אפשר לפתוח את קובץ ה־PDF בראש הדף.';
    }

    function refreshPins() {
      if (!rendered || loading) return;
      if (!sections.length) {
        status.textContent = '';
        return;
      }
      displayPins(sections,rendered,(item,origin) => selectSection(item,'pin',origin));
      markPins();
      status.textContent = !sections.some(item => item.pin.page === rendered)
        ? 'בעמוד הזה אין סעיפים עם רמזי.'
        : element('pin-list').hidden
          ? 'ליד כל סעיף מופיע סימן שאלה. לחצו עליו כדי לפתוח את רמזי.'
          : 'לעזרה מרמזי, לחצו על סימן השאלה ליד השאלה ובחרו סעיף.';
    }
    new ResizeObserver(refreshPins).observe(paper);
    picker.onchange = () => {
      const section = byId.get(picker.value);
      if (!section) return;
      if (rendered !== section.pin.page) void navigate(section.pin.page);
      selectSection(section,'picker');
    };
    pageSelect.onchange = () => {
      const selected = Number(pageSelect.value);
      if (reviewedPages.includes(selected)) void navigate(selected);
    };
    previous.onclick = () => { void navigate(page-1); };
    next.onclick = () => { void navigate(page+1); };
    function setZoom(enlarged: boolean) {
      paper.classList.toggle('enlarged',enlarged);
      zoom.setAttribute('aria-pressed',String(enlarged));
      zoom.textContent = enlarged ? 'חזרה לגודל רגיל' : 'הגדלה';
    }
    zoom.onclick = () => {
      const enlarged = !paper.classList.contains('enlarged');
      setZoom(enlarged);
      if (enlarged) scroll.scrollLeft = scroll.scrollWidth-scroll.clientWidth;
      remember();
    };
    async function restoreView() {
      const view = session.getView();
      const target = view && view.page <= pdf.numPages ? view.page : reviewedPages[0] ?? 1;
      const selected = view?.exerciseId ? byId.get(view.exerciseId) : undefined;
      setZoom(view?.zoomed ?? false);
      const rendering = rendered !== target ? navigate(target) : undefined;
      if (selected) {
        const currentHint = Number(element('hint-choices').querySelector('[aria-pressed="true"]')?.getAttribute('data-hint'));
        if (active !== selected.exerciseId || (selected.hints && currentHint !== session.getHint(selected.exerciseId))) {
          selectSection(selected,'restore');
        }
      } else if (active) {
        dismiss();
        remember();
      }
      await rendering;
    }
    // Let the student turn pages and zoom while the maps and approved rows load.
    controls.hidden = false;
    setZoom(initial?.zoomed ?? false);
    const painting = navigate(initial && initial.page <= pdf.numPages ? initial.page : 1);
    const [hintIndex,source,verified] = await Promise.all([hintIndexPromise,sourcePromise,verifiedPromise,painting]);
    const index = source ?? hintIndex;
    if (index) element('sheet-title').textContent = index.title;
    const matchingHints = hintIndex && matchesHintSource(hintIndex,source ?? hintIndex) ? hintIndex : null;
    const unavailable = expectsHints && (!matchingHints || verified.size < matchingHints.items.length);
    sections = availableSections(matchingHints,verified,source);
    loading = false;
    if (!sections.length || sections.some(item => item.pin.page > pdf.numPages)) {
      sections = [];
      refreshPins();
      notice.finish('הרמזים לדף הזה לא נטענו.');
      return;
    }
    for (const item of [...sections].sort((a,b) => a.q-b.q || a.part.localeCompare(b.part,'he'))) {
      byId.set(item.exerciseId,item);
      picker.add(new Option(label(item)+' · עמוד '+item.pin.page,item.exerciseId));
    }
    fallback.hidden = false;
    element('reader-portrait').hidden = false;
    reviewedPages = [...new Set(sections.map(item => item.pin.page))].sort((a,b) => a-b);
    for (const n of reviewedPages) pageSelect.add(new Option('עמוד '+n,String(n)));
    element('reviewed-pages').hidden = false;
    pageSelect.value = reviewedPages.includes(page) ? String(page) : '';
    // Never reset a page the student chose during loading.
    if (!initial && sequence === 1 && reviewedPages[0] !== page) await navigate(reviewedPages[0]);
    else if (rendered) refreshPins();
    else if (scroll.getAttribute('aria-busy') === 'false') showPageFailure();
    const selected = pendingSelection && byId.get(pendingSelection);
    if (selected) selectSection(selected,'restore');

    // The chat restores its current snapshot on pageshow. Restore the reader afterwards so
    // switching cached sections cannot save a stale draft over a newer visit in the same tab.
    window.addEventListener('pageshow',e => { if (e.persisted) setTimeout(() => { void restoreView(); },0); });
    notice.finish(unavailable
      ? verified.size ? 'חלק מהרמזים לא נטענו.' : 'הרמזים לדף הזה לא נטענו.'
      : undefined);
  } catch (error) {
    controls.hidden = true;
    status.textContent = '';
    notice.failed(error);
    notice.finish(link.hidden ? 'לא הצלחנו לאמת ולטעון את דף העבודה.'
      : 'לא הצלחנו להציג את דף העבודה. אפשר לפתוח את קובץ ה־PDF בראש הדף.');
  }
}
