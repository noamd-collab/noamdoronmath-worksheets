import { isolateMathRuns } from '../lib/mathDirection';
import { splitFractionMarkers, spokenFraction } from '../lib/topicFractionMarkers';
import { topicTextParts } from '../lib/topicTextParts';
import { createInlineGlossary, type InlineGlossaryMatch } from './partialWorksheetGlossaryInline';

interface GlossaryEntry {
  id: string;
  term: string;
  short: string;
  detail: string;
  example: string;
  prerequisite?: string;
  components?: ({term:string; entryId:string} | {term:string; explanation:string})[];
}

interface Glossary {
  findTerms(text: string, grade: number): (InlineGlossaryMatch & {entry: GlossaryEntry})[];
  get(id: string): GlossaryEntry | null;
  mergeAliases(aliases: unknown[]): number;
}

interface GlossaryWindow extends Window {
  NoamGlossary?: Glossary;
}

// This is the public, read-only approved phrase feed used by the original viewer.
const aliasFeedUrl = 'https://script.google.com/macros/s/AKfycbxc9lNBL_awGULrhzNWK3MRT2mq6ppPfhZPQVuTCX3rPeuX-g3vVmtdEd-mWt6rQIR6/exec?feed=1';
const feedLoads = new WeakMap<Document, Promise<number>>();

async function loadApprovedAliases(view: Window, glossary: Glossary): Promise<number> {
  const controller = new AbortController();
  const timer = view.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await view.fetch(aliasFeedUrl, {
      method: 'GET', mode: 'cors', cache: 'no-store', credentials: 'omit',
      referrerPolicy: 'no-referrer', signal: controller.signal,
    });
    if (!response.ok) return 0;
    const feed = await response.json();
    if (feed?.ok !== true || !Array.isArray(feed.aliases) || feed.aliases.length > 1200) return 0;
    return glossary.mergeAliases(feed.aliases);
  } catch {
    return 0;
  } finally {
    view.clearTimeout(timer);
  }
}

/** Use the same fraction notation and bidi rules as the worksheet topics. */
function appendGlossaryText(target: HTMLElement, text: string) {
  const doc = target.ownerDocument;
  for (const {text: run} of topicTextParts(isolateMathRuns(text))) {
    const isolated = run.startsWith('\u2066') && run.endsWith('\u2069');
    const container = isolated ? doc.createElement('bdi') : target;
    if (isolated) { container.dir = 'ltr'; target.append(container); }
    for (const piece of splitFractionMarkers(isolated ? run.slice(1, -1) : run)) {
      if (piece.kind === 'text') {
        container.append(piece.text);
        continue;
      }
      const fraction = doc.createElement('span');
      fraction.className = 'ramzi-glossary-frac';
      fraction.dir = 'ltr';
      fraction.setAttribute('role', 'img');
      fraction.setAttribute('aria-label', spokenFraction(piece.n, piece.d));
      for (const value of [piece.n, piece.d]) {
        const line = doc.createElement('span');
        line.setAttribute('aria-hidden', 'true');
        line.textContent = value;
        fraction.append(line);
      }
      container.append(fraction);
    }
  }
}

function termDetails(doc: Document, entry: GlossaryEntry, glossary: Glossary) {
  const term = doc.createElement('article');
  term.dataset.glossaryId = entry.id;
  const name = doc.createElement('h3');
  name.tabIndex = -1;
  appendGlossaryText(name, entry.term);
  term.append(name);
  const paragraphs = entry.detail.startsWith(entry.short) ? [entry.detail] : [entry.short, entry.detail];
  for (const text of paragraphs) {
    const paragraph = doc.createElement('p');
    appendGlossaryText(paragraph, text);
    term.append(paragraph);
  }
  if (entry.example) {
    const example = doc.createElement('p');
    const label = doc.createElement('strong');
    label.textContent = 'דוגמה · ';
    example.append(label);
    appendGlossaryText(example, entry.example);
    term.append(example);
  }
  if (entry.prerequisite) {
    const heading = doc.createElement('strong');
    heading.textContent = 'מה כדאי לדעת קודם?';
    const prerequisite = doc.createElement('p');
    appendGlossaryText(prerequisite, entry.prerequisite);
    term.append(heading, prerequisite);
  }
  if (entry.components?.length) {
    const parts = doc.createElement('div');
    parts.className = 'ramzi-glossary-components';
    const heading = doc.createElement('strong');
    heading.textContent = 'פירוש המילים במושג';
    parts.append(heading);
    for (const part of entry.components) {
      const meaning = 'entryId' in part ? glossary.get(part.entryId)?.short : part.explanation;
      if (!meaning) continue;
      const item = doc.createElement('details');
      const name = doc.createElement('summary');
      name.textContent = part.term;
      const definition = doc.createElement('p');
      appendGlossaryText(definition, meaning);
      item.append(name, definition);
      parts.append(item);
    }
    term.append(parts);
  }
  return term;
}

/** Highlight words in the visible hint and Ramzi's replies. Definitions open on demand. */
export function mountSectionGlossary(host: HTMLElement, grade: number, observedElements: readonly HTMLElement[],
  {localOnly = false}: {localOnly?: boolean} = {}): () => void {
  const doc = host.ownerDocument;
  const glossary = (doc.defaultView as GlossaryWindow | null)?.NoamGlossary;
  host.hidden = true;
  host.replaceChildren();
  if (!glossary || ![7, 8, 9].includes(grade)) return () => {};

  const inline = createInlineGlossary(host, id => {
    const entry = glossary.get(id);
    return entry ? termDetails(doc, entry, glossary) : null;
  });
  const textMatches = new Map<string, InlineGlossaryMatch[]>();
  function refresh() {
    for (const element of observedElements) {
      for (const row of element.querySelectorAll<HTMLElement>('li, p[data-ramzi-turn="assistant"]')) {
        if (row.closest('[hidden]')) continue;
        const text = row.textContent ?? '';
        let matches = textMatches.get(text);
        if (!matches) {
          matches = glossary!.findTerms(text, grade);
          textMatches.set(text, matches);
        }
        inline.decorate(row, matches);
      }
    }
    inline.removeDetached();
  }

  refresh();
  const observer = new doc.defaultView!.MutationObserver(refresh);
  for (const element of observedElements) {
    observer.observe(element, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['hidden']});
  }
  let active = true;
  let load = localOnly ? undefined : feedLoads.get(doc);
  if (!localOnly && !load) {
    load = loadApprovedAliases(doc.defaultView!, glossary);
    feedLoads.set(doc, load);
  }
  void load?.then(added => {
    if (added && active) {
      textMatches.clear();
      refresh();
    }
  });
  return () => {
    active = false;
    observer.disconnect();
    inline.destroy();
  };
}
